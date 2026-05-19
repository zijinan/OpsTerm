function normalizeError (label, error) {
  if (error instanceof Error) {
    return error
  }
  return new Error(`${label} failed: ${String(error)}`)
}

function waitForStartupTask (label, task, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) {
        return
      }
      settled = true
      resolve({
        ok: false,
        timedOut: true,
        error: new Error(`${label} timed out after ${timeoutMs}ms`)
      })
    }, timeoutMs)

    Promise.resolve(task)
      .then((value) => {
        if (settled) {
          return
        }
        settled = true
        clearTimeout(timer)
        resolve({
          ok: true,
          value
        })
      })
      .catch((error) => {
        if (settled) {
          return
        }
        settled = true
        clearTimeout(timer)
        resolve({
          ok: false,
          timedOut: false,
          error: normalizeError(label, error)
        })
      })
  })
}

module.exports = {
  waitForStartupTask
}
