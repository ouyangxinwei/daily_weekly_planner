// Runs the start steps one after the other. A step with a label is a feature the app can do without:
// its failure is collected and the next steps still run. A failure of any other step stops the start.
export async function runSteps(steps, run) {
  const failed = [];
  for (const { name, label, load } of steps) {
    try {
      await run(name, load);
    } catch (error) {
      if (!label) throw error;
      failed.push({ name, label, error });
    }
  }
  return failed;
}
