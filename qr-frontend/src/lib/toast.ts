import { gooeyToast } from "goey-toast"

/**
 * Makes each message replace the one before it. goey-toast shows three at once
 * and holds back the next, so quick actions would get their feedback too late.
 */
const replacing =
  <Args extends unknown[]>(show: (...args: Args) => unknown) =>
  (...args: Args) => {
    gooeyToast.dismiss()
    show(...args)
  }

export const toast = {
  success: replacing(gooeyToast.success),
  error: replacing(gooeyToast.error),
  warning: replacing(gooeyToast.warning),
  info: replacing(gooeyToast.info),
  promise: replacing(gooeyToast.promise),
}
