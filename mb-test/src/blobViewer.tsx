import { useState, useEffect } from 'react';
export const BlobImageViewer=({imageBlob}:{imageBlob:Blob})=>{
  const[imageUrl,setImageUrl]=useState<string|null>(null);
  useEffect(()=>{
    if(!imageBlob){
      setImageUrl(null);
      return;
    }
    const objectUrl=URL.createObjectURL(imageBlob);
    setImageUrl(objectUrl);
    return()=>URL.revokeObjectURL(objectUrl);
  },[imageBlob]);
  if(!imageUrl)return null;
  return<img
    src={imageUrl}
    alt="Uploaded preview"
    style={{
      width: 'auto',
      height: 'auto',
      maxWidth: '100%', // Prevents large images from overflowing their container
      display: 'block',
    }}
  />;
};
export default BlobImageViewer;