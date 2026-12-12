# Documentation for mb-fs2:

## ModTypes

### `enterDirectoryFromScope(uuid:string)=>void`
Enters a directory using the UUID of an FS Object in the current directory.
uuid: The UUIDv4 of the directory to enter

#### Example:
```tsx
const exampleUuid=uuidv4();
return(
<button onClick={()=>enterDirectoryFromScope(exampleUuid)}>Enter Directory</button>)
```

### `enterParentDirectory()=>void`
Enters the parent directory

#### Example:
```tsx
<button onClick={enterParentDirectory}>^ Parent</button>
```

### `enterDirectoryFromPath(path:string[])=>void`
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

### `getFilesystemObjectInfo(path:string[], uiid:string)=>mbfs.File|mbfs.Directory`
Returns the filesystem object, allowing its info to be retrieved.
path: The path (given as a `string[]`)
uuid: The uuid of the specific file/directory to search for

#### Example:
```ts
const exampleUUID=uuidv4();
//Assume there is a valid reference to a file
//which is located in ~/Documents/ExampleDir and
//has a UUID of exampleUUID.

const exampleFile:mbfs.File|mbfs.Directory=getFileSystemObjectInfo(
    ["~","Documents","ExampleDir"],
    exampleUUID
);

const isDirectory:boolean=exampleFile.metadata.typeof.directory;
// Returns false because the target is a file, not a directory
```

### `getUuidsFromDirectoryNames:(names:string[])=>string[]`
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
   
### `getUuidsFromFileNames(names:string[])=>string[]`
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

### `getNamesFromUuids(uuids:string[])=>string[]`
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

### `getDirectoryContents(path:string[])=>mbfs.Directory`
#### TBA

### `getCurrentScope()=>string[]`
#### TBA

### `getCurrentDirTree()=>string[]`
#### TBA

### `createFile(path:string[],fileData:mbfs.File)=>string`
Analogous to `createDirectory()` and `createFsObject()`

Creates a file at the specified path and returns the UUID as a string
path: The path where the file should be created
data: The file name, type, and metadata

#### Example:
```tsx
return(<button onClick={()=>{
    fsMod.createFile(directoryTree,{
        name:"README",
        type:"md",
        data:"Example File Contents",
        metadata:{
            access:{
                read:{
                    administrators:true,
                    users:true,
                    guests:false,
                }
                write:{
                    administrators:true,
                    users:false,
                    guests:false
                }
            },
            date:{
                created:new Date(),
                modified:new Date(),
                accessed:new Date()
            },
            originalCreator:"exampleUser",
            typeof:{
                system:false,
                directory:false,
                executable:false
            }
        }
    })}}>Create README</button>)
```

### `createDirectory(path:string[], fileData:mbfs.Directory)=>string`
Analogous to `createFile()` and `createFsObject()`

Creates a directory at the specified path and returns the UUID as a string
path: The path where the directory should be created
data: The directory name and metadata

#### Example:
```tsx
return(<button onClick={()=>{
    fsMod.createDirectory(directoryTree,{
        name:"ExampleDir",
        data:{},
        metadata:{
            access:{
                read:{
                    administrators:true,
                    users:true,
                    guests:false,
                }
                write:{
                    administrators:true,
                    users:false,
                    guests:false
                }
            },
            date:{
                created:new Date(),
                modified:new Date(),
                accessed:new Date()
            },
            originalCreator:"exampleUser",
            typeof:{
                system:false,
                directory:true,
                executable:false
            }
        }
    })}}>Create README</button>)
```

### `createFsObject(path:string[],fileData:mbfs.File|mbfs.Directory)=>string`
Analogous to `createFile()` and `createDirectory()`

Creates a file or directory at the specified path and returns the UUID as a string
path: The path at which the FS Object should be instantiated
fileData: The name, type (if applicable), and metadata of the file/directory

#### Note:
TS will automatically detect whether the object given for fileData fits the type of File or Directory. If the object does not fit either type, the program will throw an error.

#### Examples:
To Create File
```tsx
return(<button onClick={()=>{
    fsMod.createFsObject(directoryTree,{
        name:"README",
        type:"md",
        data:"Example File Contents",
        metadata:{
            access:{
                read:{
                    administrators:true,
                    users:true,
                    guests:false,
                }
                write:{
                    administrators:true,
                    users:false,
                    guests:false
                }
            },
            date:{
                created:new Date(),
                modified:new Date(),
                accessed:new Date()
            },
            originalCreator:"exampleUser",
            typeof:{
                system:false,
                directory:false,
                executable:false
            }
        }
    })}}>Create README</button>)
```

To Create Directory:
```tsx
return(<button onClick={()=>{
    fsMod.createFsObject(directoryTree,{
        name:"ExampleDir",
        data:{},
        metadata:{
            access:{
                read:{
                    administrators:true,
                    users:true,
                    guests:false,
                }
                write:{
                    administrators:true,
                    users:false,
                    guests:false
                }
            },
            date:{
                created:new Date(),
                modified:new Date(),
                accessed:new Date()
            },
            originalCreator:"exampleUser",
            typeof:{
                system:false,
                directory:true, // Notice "directory" being true. This is the difference between
                                // this example and the previous one.
                executable:false
            }
        }
    })}}>Create README</button>)
```

### `deleteFilesystemObject(path:string[],uuidOfFile:string)=>void`
Inverse of `createFsObject()`

Deletes an FS Object at a specified path
path: The path of the target FS Object to delete
uuidOfFile: the UUIDv4 of the target file

#### Example:
```tsx
targetFileUuid=uuidv4(); //Assume this UUID points to a real file

return(
<button onClick={deleteFilesystemObject(directoryTree,targetFileUUid)}>Delete TargetFile</button>
)
```

#### Note:
`deleteFilesystemObject()` does not differentiate files from directories. To differentiate, you can use the  `getFilesystemObjectInfo()` function as shown below.
```tsx
const isDirectory:boolean = getFilesystemObjectInfo(targetFileUuid).metadata.typeof.directory;
```