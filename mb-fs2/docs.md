# Documentation for mb-fs2:

## ModTypes

### `enterDirectoryFromScope(uuid:string):void`
Enters a directory using the UUID of a file in the current directory.
uuid: The UUIDv4 of the directory to enter

#### Example:
```tsx
const exampleUuid=uuidv4();
return(
<button onClick={()=>enterDirectoryFromScope(uuidv4)}>Enter Directory</button>)
```

### `enterParentDirectory():void`
Enters the parent directory

#### Example:
```tsx
<button onClick={enterParentDirectory}>^ Parent</button>
```

### `enterDirectoryFromPath(path:string[]):void`
Enters a directory from a given path, as an `string[]`
path: The path of the directory to enter

#### Example:
```tsx
const examplePath:string[] = ["~","Documents","ExampleDir"];
return(
    <button onClick={() =>         enterDirectoryFromPath(examplePath)}>
    This button enters Documents/ExampleDir
    </button>
)
```

### `getFilesystemObjectInfo(path:string[], uiid:string):mbfs.File|mbfs.Directory`
Returns the filesystem object, allowing its info to be retrieved.
path: The path (given as a `string[]`)
uuid: The uuid of the specific file/directory to search for

#### Example:
```ts
const exampleUUID=uuidv4();
//Assume there is a valid reference to a file
//which is located in ~/Documents/ExampleDir and
//has a UUID of exampleUUID.

const exampleFile=getFileSystemObjectInfo(
    ["~","Documents","ExampleDir"],
    exampleUUID
);
```

### `getUuidsFromDirectoryNames:(names:string[]):string[]`
Analogous to `getUuidsFromFileNames()`

Returns a `string[]` containing the UUIDs that correspond to the directory names provided.
names: A `string[]` containing the provided directory names

#### Example:
```ts
const dirNamesToSearch=['name1','name2','name3']
//Assume these are valid directory names.

const dirUuids:string[]=getUuidsFromDirectoryNames(dirNamesToSearch);
```

Also works for arrays with one object
```ts
const fileUuid=getUuidsFromDirectoryNames(["exampleName"]);
```
   
### `getUuidsFromFileNames(names:string[]):string[]`
Analogous to `getUuidsFromDirectoryNames()`

Returns a `string[]` containing the UUIDs that correspond to the directory names provided.
names: A `string[]` containing the provided file names

#### Example
```ts
const fileNamesToSearch=['name1','name2','name3']
//Assume these are valid file names

const fileUuids:string[]=getUuidsFromFileNames(fileNamesToSearch);
```

Also works for arrays with one object
```ts
const fileUuid=getUuidsFromFileNames(["exampleName"]);
```

### `getNamesFromUuids(uuids:string[]):string[]`
Returns a `string[]` containing the names that correspond to the file/directory UUIDs
uuids: A `string[]` containing the input UUIDs

#### Example:
```ts
const fileUuids:string[]; //Assume this array contains
//values referencing a valid UUID

const fileNames:string[]=getNamesFromUuids(fileUuids);
```

Also works for an array with one object
```ts
const exampleUuid:string; //Assume this string contains
//a value referencing a valid UUID
const fileName=getNamesFromUuids(exampleUuid);
```


### `getFileSystem():void`
#### TBA

### `getDirectoryContents(path:string[]):mbfs.Directory`
#### TBA

### `getCurrentScope():string[]`
#### TBA

### `getCurrentDirTree():string[]`
#### TBA