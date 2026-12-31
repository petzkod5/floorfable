export type ModelName = "trellis2" | "pixal3d";
export type Workflow = Readonly<Record<string, Node>>;

type Link = readonly [string, number];
type Input = string | number | boolean | Link;
type Node = { class_type: string; inputs: Readonly<Record<string, Input>> };
type Order = { model: ModelName; picture: string; seed: number };

export const SETTINGS = {
  resolution: 1024,
  textureSide: 1024,
  remeshing: 384,
  triangles: 20_000,
  structureSteps: 12,
  shapeSteps: 20,
  detailSteps: 12,
  textureSteps: 12,
} as const;

export const WEIGHTS: Readonly<Record<ModelName, string>> = {
  trellis2: "trellis_2_int8_convrot.safetensors",
  pixal3d: "pixal3d_int8_convrot.safetensors",
};

export const SHAPE_OUTPUT = "saveShape";
export const CUTOUT_OUTPUT = "saveCutout";

export function buildWorkflow({ model, picture, seed }: Order): Workflow {
  return {
    ...cutOutProduct(picture, model),
    ...(model === "pixal3d" ? describeForPixal3d() : describeForTrellis2()),
    ...loadModels(model),
    ...makeStructure(seed),
    ...makeShape(seed),
    ...makeTexture(seed),
    ...makeMesh(model),
  };
}

function cutOutProduct(picture: string, model: ModelName): Workflow {
  return {
    picture: node("LoadImage", { image: picture }),
    cutter: node("LoadBackgroundRemovalModel", { bg_removal_name: "birefnet.safetensors" }),
    cutout: node("RemoveBackground", { bg_removal_model: from("cutter"), image: from("picture") }),
    cutoutPicture: node("MaskToImage", { mask: from("cutout") }),
    [CUTOUT_OUTPUT]: node("PreviewImage", { images: from("cutoutPicture") }),
    product: node("ImageCropToMask", {
      images: from("picture"),
      masks: from("cutout"),
      width: 1024,
      height: 1024,
      pad_factor: model === "pixal3d" ? 1.1 : 1,
      grow_mask: 0,
      background: "#000000",
    }),
    eyes: node("CLIPVisionLoader", { clip_name: "dino_v3_L_naf_fp32.safetensors" }),
  };
}

function describeForTrellis2(): Workflow {
  return {
    seen: node("Trellis2Conditioning", { clip_vision_model: from("eyes"), image: from("product") }),
  };
}

function describeForPixal3d(): Workflow {
  return {
    depthModel: node("LoadMoGeModel", { model_name: "moge_2_vitl_normal_fp16.safetensors" }),
    depth: node("MoGeInference", {
      moge_model: from("depthModel"),
      image: from("product"),
      resolution_level: 9,
      fov_x_degrees: 0,
      batch_size: 4,
      force_projection: true,
      apply_mask: true,
      refine_steps: 3,
    }),
    angle: node("MoGeGeometryToFOV", { moge_geometry: from("depth"), axis: "horizontal", unit: "degrees" }),
    seen: node("Pixal3DConditioning", {
      clip_vision_model: from("eyes"),
      image: from("product"),
      camera_angle_x: from("angle"),
    }),
  };
}

function loadModels(model: ModelName): Workflow {
  return {
    model: node("UNETLoader", { unet_name: WEIGHTS[model], weight_dtype: "default" }),
    shapeCoder: node("VAELoader", { vae_name: "trellis_2_shape_vae_bf16.safetensors" }),
    textureCoder: node("VAELoader", { vae_name: "trellis_2_texture_vae_bf16.safetensors" }),
    guidedStructure: node("CFGOverride", { model: from("model"), cfg: 1, start_percent: 0.667, end_percent: 1 }),
    scaledStructure: node("RescaleCFG", { model: from("guidedStructure"), multiplier: 0.7 }),
    structureModel: node("ModelSamplingSD3", { model: from("scaledStructure"), shift: 5 }),
    guidedShape: node("CFGOverride", { model: from("model"), cfg: 1, start_percent: 0.769, end_percent: 1 }),
    shapeModel: node("RescaleCFG", { model: from("guidedShape"), multiplier: 0.5 }),
  };
}

function makeStructure(seed: number): Workflow {
  return {
    emptyStructure: node("EmptyTrellis2LatentStructure", { batch_size: 1 }),
    structure: node("KSampler", {
      ...sampling(seed, SETTINGS.structureSteps, 7.5),
      model: from("structureModel"),
      positive: from("seen"),
      negative: from("seen", 1),
      latent_image: from("emptyStructure"),
    }),
    voxels: node("VaeDecodeStructureTrellis2", {
      samples: from("structure"),
      vae: from("shapeCoder"),
      resolution: "32",
    }),
  };
}

function makeShape(seed: number): Workflow {
  return {
    roughStage: node("Trellis2ShapeStage", {
      positive: from("seen"),
      negative: from("seen", 1),
      voxel: from("voxels"),
    }),
    roughShape: node("KSampler", {
      ...sampling(seed, SETTINGS.shapeSteps, 7.5),
      model: from("shapeModel"),
      ...stage("roughStage"),
    }),
    fineStage: node("Trellis2UpsampleStage", {
      positive: from("roughStage"),
      negative: from("roughStage", 1),
      shape_latent: from("roughShape"),
      vae: from("shapeCoder"),
      target_resolution: SETTINGS.resolution,
    }),
    fineShape: node("KSampler", {
      ...sampling(seed, SETTINGS.detailSteps, 7.5),
      scheduler: "simple",
      model: from("shapeModel"),
      ...stage("fineStage"),
    }),
    shape: node("VaeDecodeShapeTrellis", { samples: from("fineShape"), vae: from("shapeCoder") }),
  };
}

function makeTexture(seed: number): Workflow {
  return {
    textureStage: node("Trellis2TextureStage", {
      positive: from("fineStage"),
      negative: from("fineStage", 1),
      shape_latent: from("fineShape"),
    }),
    texture: node("KSampler", {
      ...sampling(seed + 1, SETTINGS.textureSteps, 1),
      model: from("model"),
      ...stage("textureStage"),
    }),
    colours: node("VaeDecodeTextureTrellis", {
      samples: from("texture"),
      vae: from("textureCoder"),
      shape_subdivides: from("shape", 1),
    }),
  };
}

function makeMesh(model: ModelName): Workflow {
  return {
    closed: node("RemeshMesh", {
      mesh: from("shape"),
      resolution: SETTINGS.remeshing,
      sign_mode: "udf",
      "sign_mode.qef": false,
      "sign_mode.drop_inverted_components": false,
      "sign_mode.drop_enclosed_components": false,
      band: 1,
      project_back: 0,
      fix_poles: false,
      smooth_iters: 20,
      drop_small_components: 0.01,
      precluster_max_verts: 20_000_000,
    }),
    light: node("DecimateMesh", {
      mesh: from("closed"),
      target_face_count: SETTINGS.triangles,
      placement_mode: "midpoint",
    }),
    smooth: node("MeshSmoothNormals", { mesh: from("light"), crease_angle: 180 }),
    unfolded: node("UnwrapMesh", {
      mesh: from("smooth"),
      segmenter: "pec",
      resolution: SETTINGS.textureSide,
      padding: 1,
      weld_distance: 0.0002,
    }),
    painted: node("BakeTextureFromVoxel", {
      mesh: from("unfolded"),
      voxel_colors: from("colours"),
      texture_size: SETTINGS.textureSide,
      reference_mesh: from("shape"),
    }),
    textured: node("ApplyTextureToMesh", { mesh: from("unfolded"), base_color: from("painted") }),
    finished: node("MeshSmoothNormals", { mesh: from("textured"), crease_angle: 180 }),
    [SHAPE_OUTPUT]: node("SaveGLB", { mesh: from("finished"), filename_prefix: `floorfable/${model}` }),
  };
}

function stage(name: string): Readonly<Record<string, Link>> {
  return { positive: from(name), negative: from(name, 1), latent_image: from(name, 2) };
}

function sampling(seed: number, steps: number, cfg: number): Readonly<Record<string, Input>> {
  return { seed, steps, cfg, sampler_name: "euler", scheduler: "normal", denoise: 1 };
}

function node(kind: string, inputs: Node["inputs"]): Node {
  return { class_type: kind, inputs };
}

function from(name: string, output = 0): Link {
  return [name, output];
}
