export function createSingleFlight<Args extends unknown[], Result>(
  task: (...args: Args) => Promise<Result>,
) {
  let inFlight: Promise<Result> | undefined;

  return (...args: Args): Promise<Result> => {
    if (!inFlight) {
      inFlight = task(...args).finally(() => {
        inFlight = undefined;
      });
    }
    return inFlight;
  };
}
