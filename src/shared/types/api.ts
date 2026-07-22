export type ApiFieldError = {
  /** Omitted for errors that aren't tied to a specific request field. */
  field?: string
  message: string
}

/** Error response body — flat, no envelope. `errors` is always present. */
export type ApiError = {
  message: string
  errors: ApiFieldError[]
}
