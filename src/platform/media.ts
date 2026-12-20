import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { Asset } from 'expo-media-library';
import { fromBase64, type ItemKind } from '../core';
import { deleteTempFile, readUri, writeTempFile } from './blobs';

export const MAX_IMPORT_BYTES = 250 * 1024 * 1024;

export type Picked = {
  kind: ItemKind;
  name: string;
  mime: string;
  uri: string;
  size?: number;
  width?: number;
  height?: number;
  duration?: number;
  assetId?: string | null;
};

export async function pickMedia(allowVideo: boolean): Promise<Picked[] | null> {
  // Android uses the system photo picker, which needs no permission. On iOS we ask for library
  // access only so we can offer to remove originals; picking works either way.
  if (Platform.OS === 'ios') await ImagePicker.requestMediaLibraryPermissionsAsync().catch(() => undefined);
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: allowVideo ? ['images', 'videos'] : ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 0,
    quality: 1,
    exif: false,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  if (res.canceled) return [];
  return res.assets.map((a, i) => {
    const video = a.type === 'video' || a.type === 'pairedVideo';
    return {
      kind: video ? 'video' : 'photo',
      name: a.fileName || `${video ? 'Video' : 'Photo'} ${i + 1}.${video ? 'mp4' : 'jpg'}`,
      mime: a.mimeType || (video ? 'video/mp4' : 'image/jpeg'),
      uri: a.uri,
      size: a.fileSize,
      width: a.width,
      height: a.height,
      duration: a.duration ?? undefined,
      assetId: a.assetId,
    };
  });
}

export async function takePhoto(): Promise<Picked[] | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9, exif: false });
  if (res.canceled) return [];
  return res.assets.map((a) => ({
    kind: 'photo' as const,
    name: a.fileName || `Camera ${new Date().toISOString().slice(0, 10)}.jpg`,
    mime: a.mimeType || 'image/jpeg',
    uri: a.uri,
    size: a.fileSize,
    width: a.width,
    height: a.height,
  }));
}

export async function pickFiles(): Promise<Picked[]> {
  const res = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
  if (res.canceled) return [];
  return res.assets.map((a) => {
    const mime = a.mimeType || 'application/octet-stream';
    const kind: ItemKind = mime.startsWith('image/') ? 'photo' : mime.startsWith('video/') ? 'video' : 'file';
    return { kind, name: a.name, mime, uri: a.uri, size: a.size };
  });
}

export async function readPicked(p: Picked): Promise<Uint8Array> {
  return readUri(p.uri);
}

export async function makeThumb(uri: string): Promise<Uint8Array | undefined> {
  try {
    const ctx = ImageManipulator.manipulate(uri).resize({ width: 360 });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    return out.base64 ? fromBase64(out.base64) : undefined;
  } catch {
    return undefined;
  }
}

/** Asks the OS to delete the originals from the photo library. The OS shows its own confirmation. */
export async function deleteOriginals(assetIds: string[]): Promise<boolean> {
  if (!assetIds.length || Platform.OS !== 'ios') return false;
  try {
    await Asset.delete(assetIds.map((id) => new Asset(id)));
    return true;
  } catch {
    return false;
  }
}

/** Decrypted copy goes to a private cache file, is shared, then deleted. */
export async function shareDecrypted(name: string, mime: string, data: Uint8Array) {
  const uri = writeTempFile(name, data);
  try {
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: name });
  } finally {
    setTimeout(() => deleteTempFile(uri), 60_000);
  }
}
