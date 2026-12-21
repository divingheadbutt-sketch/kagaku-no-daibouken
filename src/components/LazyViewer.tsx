// Loads the 3D viewer (and Three.js, the biggest part of the app) only when a 3D model is opened,
// so the first screen opens faster on the iPad.
import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { MoleculeViewer as Viewer } from './MoleculeViewer';
import { Ruby } from './Ruby';

type Props = Parameters<typeof Viewer>[0];
let loaded: ComponentType<Props> | null = null;

export function LazyViewer(props: Props) {
  const [View, setView] = useState<ComponentType<Props> | null>(() => loaded);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (View) return;
    let alive = true;
    import('./MoleculeViewer')
      .then((m) => {
        loaded = m.MoleculeViewer;
        if (alive) setView(() => m.MoleculeViewer);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (View) return <View {...props} />;
  return (
    <div class="viewer3d viewer-loading" role="status">
      <Ruby text={failed ? '3Dの{模型|もけい}を{読|よ}みこめなかったよ。ネットにつながっているか{確|たし}かめてね。' : '3Dの{模型|もけい}を{準備|じゅんび}しているよ…'} />
    </div>
  );
}
