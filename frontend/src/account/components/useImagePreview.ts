import { useEffect, useRef, useState } from 'react';
import { imageFileError } from '../../shared/scripts/image-file.mjs';

export function useImagePreview(width: number, height: number, successMessage = '') {
  const generation = useRef(0);
  const [image, setImage] = useState<ImageData>();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => () => { generation.current++; }, []);

  function reset(nextImage?: ImageData, nextMessage = '') {
    generation.current++;
    setImage(nextImage);
    setPending(false);
    setMessage(nextMessage);
  }

  async function load(file: File) {
    const request = ++generation.current;
    const error = imageFileError(file);
    setPending(!error);
    setMessage(error || 'Готовим предпросмотр…');
    if (error) return;

    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file);
      if (request !== generation.current) return;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const scale = Math.max(width / bitmap.width, height / bitmap.height);
      const scaledWidth = bitmap.width * scale;
      const scaledHeight = bitmap.height * scale;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, (width - scaledWidth) / 2, (height - scaledHeight) / 2, scaledWidth, scaledHeight);
      setImage(context.getImageData(0, 0, width, height));
      setMessage(successMessage);
    } catch {
      if (request === generation.current) setMessage('Не удалось прочитать изображение. Выберите другой файл.');
    } finally {
      bitmap?.close();
      if (request === generation.current) setPending(false);
    }
  }

  return { image, pending, message, reset, load };
}
