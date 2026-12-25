type SlowBody = { body: ReadableStream; reading: Promise<null>; arrive: () => void };

export function slowBody(content: BodyInit): SlowBody {
  const reading = Promise.withResolvers<null>();
  const arrival = Promise.withResolvers<null>();
  const body = new ReadableStream(
    {
      pull: async (controller) => {
        reading.resolve(null);
        await arrival.promise;
        controller.enqueue(new Uint8Array(await new Response(content).arrayBuffer()));
        controller.close();
      },
    },
    { highWaterMark: 0 },
  );
  return { body, reading: reading.promise, arrive: () => arrival.resolve(null) };
}
