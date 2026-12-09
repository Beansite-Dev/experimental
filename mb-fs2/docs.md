# Documentation for mb-fs2:

## ModTypes

### `enterDirectoryFromScope(uuid:string)=>void`
uuid: The UUIDv4 of the directory to enter

Example:
```tsx
const exampleUuid=uuidv4();
<button onClick={()=>enterDirectoryFromScope(uuidv4)}>Enter Directory</button>
```