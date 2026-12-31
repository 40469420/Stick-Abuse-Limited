declare module '*.png' {
  const url: string
  export default url
}
declare module '*.gif' {
  const source: string
  export default source
}
declare module '*.webp' {
  const source: string
  export default source
}
declare module '*.mp4' {
  const source: string
  export default source
}

declare module '*.md?raw' {
  const text: string
  export default text
}
