import type { GPUImageData, GPUImageDataOutput } from "oidn-webgpu";

export type Images = { color: GPUImageData; albedo: GPUImageData; normal: GPUImageData };

const ROWS_AT_ONCE = 64;
const GROUP_SIZE = 8;

const RESTORE_RELIEF = `
const REACH = 8;
const SAME_SIDE = 0.09;
const SAME_COLOR = 0.01;
const FLAT = 0.0002;
const ALL_AROUND = 289.0;
const DARKEST = 0.5;

@group(0) @binding(0) var traced: texture_2d<f32>;
@group(0) @binding(1) var colors: texture_2d<f32>;
@group(0) @binding(2) var directions: texture_2d<f32>;
@group(0) @binding(3) var<storage, read> denoised: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> restored: array<vec4f>;
@group(0) @binding(5) var<uniform> firstRow: u32;

fn pairs( left: vec3f, right: vec3f ) -> mat3x3f {
  return mat3x3f( left * right.x, left * right.y, left * right.z );
}

fn solve( matrix: mat3x3f, wanted: vec3f ) -> vec3f {
  let first = cross( matrix[ 1 ], matrix[ 2 ] );
  let second = cross( matrix[ 2 ], matrix[ 0 ] );
  let third = cross( matrix[ 0 ], matrix[ 1 ] );
  return vec3f( dot( first, wanted ), dot( second, wanted ), dot( third, wanted ) ) / dot( matrix[ 0 ], first );
}

@compute @workgroup_size( ${GROUP_SIZE}, ${GROUP_SIZE} )
fn restoreRelief( @builtin( global_invocation_id ) id: vec3u ) {
  let size = vec2i( textureDimensions( traced ) );
  let here = vec2i( id.xy ) + vec2i( 0, i32( firstRow ) );
  if ( any( here >= size ) ) {
    return;
  }
  let color = textureLoad( colors, here, 0 ).rgb;
  let direction = textureLoad( directions, here, 0 ).rgb;
  var count = 0.0;
  var tilt = vec3f( 0.0 );
  var lost = vec3f( 0.0 );
  var tiltPairs = mat3x3f();
  var lostPairs = mat3x3f();
  let start = max( here - REACH, vec2i( 0 ) );
  let end = min( here + REACH, size - 1 );
  for ( var y = start.y; y <= end.y; y++ ) {
    for ( var x = start.x; x <= end.x; x++ ) {
      let near = vec2i( x, y );
      let nearTilt = textureLoad( directions, near, 0 ).rgb - direction;
      let otherColor = textureLoad( colors, near, 0 ).rgb - color;
      if ( dot( nearTilt, nearTilt ) > SAME_SIDE || dot( otherColor, otherColor ) > SAME_COLOR ) {
        continue;
      }
      let clean = denoised[ y * size.x + x ].rgb;
      let nearLost = clamp( textureLoad( traced, near, 0 ).rgb - clean, -clean, clean );
      count += 1.0;
      tilt += nearTilt;
      lost += nearLost;
      tiltPairs += pairs( nearTilt, nearTilt );
      lostPairs += pairs( nearTilt, nearLost );
    }
  }
  tilt /= count;
  lost /= count;
  let doubt = FLAT * ALL_AROUND / count;
  let flatness = mat3x3f( doubt, 0.0, 0.0, 0.0, doubt, 0.0, 0.0, 0.0, doubt );
  let spread = tiltPairs * ( 1.0 / count ) - pairs( tilt, tilt ) + flatness;
  let relief = solve( spread, -tilt ) * ( lostPairs * ( 1.0 / count ) - pairs( tilt, lost ) );
  let index = here.y * size.x + here.x;
  let clean = denoised[ index ];
  restored[ index ] = vec4f( clean.rgb + clamp( relief, -clean.rgb * DARKEST, clean.rgb ), clean.a );
}
`;

type Work = {
  device: GPUDevice;
  pipeline: GPUComputePipeline;
  sources: (GPUBuffer | GPUTexture)[];
  width: number;
  height: number;
  signal: AbortSignal;
};

export async function restoreRelief(
  device: GPUDevice,
  { color, albedo, normal }: Images,
  { data: denoised, width, height }: GPUImageDataOutput,
  signal: AbortSignal,
): Promise<GPUImageDataOutput> {
  const pipeline = await createPipeline(device);
  const data = await createBuffer(device, denoised.size);
  const sources = [color.data, albedo.data, normal.data, denoised, data];
  await restoreFrom(0, { device, pipeline, sources, width, height, signal });
  return { data, width, height };
}

async function restoreFrom(row: number, work: Work): Promise<void> {
  if (row >= work.height) {
    return;
  }
  work.signal.throwIfAborted();
  submitRows(row, work);
  await work.device.queue.onSubmittedWorkDone();
  await restoreFrom(row + ROWS_AT_ONCE, work);
}

function submitRows(row: number, { device, pipeline, sources, width }: Work): void {
  const entries = [...sources, createNumber(device, row)].map((source, binding) => ({
    binding,
    resource: source instanceof GPUBuffer ? { buffer: source } : source.createView(),
  }));
  const commands = device.createCommandEncoder();
  const pass = commands.beginComputePass();
  pass.setPipeline(pipeline);
  pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries }));
  pass.dispatchWorkgroups(Math.ceil(width / GROUP_SIZE), ROWS_AT_ONCE / GROUP_SIZE);
  pass.end();
  device.queue.submit([commands.finish()]);
}

function createNumber(device: GPUDevice, value: number): GPUBuffer {
  const buffer = device.createBuffer({ size: 4, usage: GPUBufferUsage.UNIFORM, mappedAtCreation: true });
  new Uint32Array(buffer.getMappedRange()).set([value]);
  buffer.unmap();
  return buffer;
}

async function createBuffer(device: GPUDevice, size: number): Promise<GPUBuffer> {
  device.pushErrorScope("out-of-memory");
  const buffer = device.createBuffer({ size, usage: GPUBufferUsage.STORAGE });
  const problem = await device.popErrorScope();
  if (problem) {
    throw new Error(problem.message);
  }
  return buffer;
}

async function createPipeline(device: GPUDevice): Promise<GPUComputePipeline> {
  const shader = device.createShaderModule({ code: RESTORE_RELIEF });
  return device.createComputePipelineAsync({
    layout: "auto",
    compute: { module: shader, entryPoint: "restoreRelief" },
  });
}
