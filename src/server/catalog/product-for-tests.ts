export const catalogVariant = {
  id: "shop:a:1",
  title: null,
  sku: null,
  price: 1000,
  compareAtPrice: null,
  currency: "USD",
  inStock: true,
  discontinued: false,
  dimensions: { widthCm: 213.4, depthCm: 91.4, heightCm: 81.3, heightIsNominal: false },
  sceneSize: { x: 2.134, y: 0.813, z: 0.914 },
};

export const catalogProduct = {
  id: "shop:a/1",
  source: "shop",
  status: "available",
  url: "https://shop.test/a",
  title: "Aria Sofa",
  brand: null,
  description: "Deep and comfy.",
  category: { slug: "sofa", label: "Sofas", group: "seating", rooms: ["living"] },
  mounting: "floor",
  images: [
    {
      url: "https://pictures.test/full.webp",
      thumbnailUrl: "https://pictures.test/thumbnail.webp",
      widthPx: 1600,
      heightPx: 1200,
    },
  ],
  variants: [catalogVariant],
  firstSeenAt: "2026-12-21T21:00:00.000Z",
  updatedAt: "2026-12-21T21:00:00.000Z",
};
