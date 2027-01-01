import { Suspense, type ComponentProps } from 'react';
import { Text } from '@react-three/drei';

export const LOCAL_3D_FONT = '/fonts/DejaVuSans-Bold.ttf';

export function SafeText(props: ComponentProps<typeof Text>) {
  return (
    <Suspense fallback={null}>
      <Text font={LOCAL_3D_FONT} {...props} />
    </Suspense>
  );
}
