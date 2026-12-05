import { useLayoutEffect, useRef } from 'react';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'canvas'>, 'width' | 'height'> & {
  image: ImageData;
  width: number;
  height: number;
};

export function PreviewCanvas({ image, width, height, ...props }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    if (image.width === width && image.height === height) {
      context.putImageData(image, 0, 0);
      return;
    }
    const source = document.createElement('canvas');
    source.width = image.width;
    source.height = image.height;
    source.getContext('2d')!.putImageData(image, 0, 0);
    context.clearRect(0, 0, width, height);
    context.drawImage(source, 0, 0, width, height);
  }, [image, width, height]);

  return <canvas {...props} ref={ref} width={width} height={height} />;
}
