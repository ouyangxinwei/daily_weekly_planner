// Records an action in the runtime log. Actions started by another action share its execution id.
const running = [];

// name: text, or a function that makes it from the arguments. moduleName: function that gives the open partition.
export function traced(name, moduleName, action) {
  return (...args) => {
    const logger = window.AppLogger, module = moduleName();
    if (!logger) return action(...args);
    const trace = logger.start(module, typeof name === 'function' ? name(...args) : name, { module }, running.at(-1));
    running.push(trace);
    try {
      const result = action(...args);
      logger.end(trace, result === false ? 'NO_CHANGE' : 'SUCCESS');
      return result;
    } catch (error) {
      logger.fail(trace, error);
      throw error;
    } finally {
      running.pop();
    }
  };
}
