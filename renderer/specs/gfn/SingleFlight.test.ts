import { describe, expect, it, vi } from "vitest";
import { createSingleFlight } from "@/web/background/single-flight";

describe("createSingleFlight", () => {
  it("shares one in-flight promise and permits a later refresh", async () => {
    let resolveTask!: (value: number) => void;
    const task = vi.fn(
      () =>
        new Promise<number>((resolve) => {
          resolveTask = resolve;
        }),
    );
    const run = createSingleFlight(task);

    const first = run();
    const second = run();
    expect(task).toHaveBeenCalledTimes(1);

    resolveTask(42);
    await expect(first).resolves.toBe(42);
    await expect(second).resolves.toBe(42);

    const third = run();
    expect(task).toHaveBeenCalledTimes(2);
    resolveTask(84);
    await expect(third).resolves.toBe(84);
  });
});
