/* oxlint-disable typescript/consistent-type-imports -- an import at the top would turn this file into a module, and the declaration would no longer be seen */
declare module "virtual:data" {
  export const data: import("./types").Data | null
  /** Without what rests only on online trees. */
  export const proven: import("./types").Data | null
  export const errors: string[]
}
