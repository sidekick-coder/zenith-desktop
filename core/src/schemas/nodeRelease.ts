export interface NodeReleaseSchema {
    version: string
    lts: string | boolean
    date: string
    files: string[]
}
