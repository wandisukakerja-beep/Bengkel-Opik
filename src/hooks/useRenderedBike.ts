import { useEffect, useState } from 'react';
import { BikeGeneration } from '../data/bikes';
import { BodyColor, BODY_COLORS, ClearFinishMode, RimColor } from '../data/colors';
import { renderBikeCustomization } from '../utils/rimRenderer';

const DEFAULT_BODY = BODY_COLORS[0];

export function useRenderedBike(
  generation: BikeGeneration,
  rimColor: RimColor,
  rimFinish: ClearFinishMode,
  bodyColor: BodyColor = DEFAULT_BODY,
  bodyFinish: ClearFinishMode = 'gloss'
) {
  const { visual } = generation;
  const isOriginalBody = Boolean(bodyColor.isOriginal) && bodyFinish === 'gloss';

  const immediateSrc =
    isOriginalBody &&
    visual.preRenderedFinishes &&
    visual.preRenderedFinishes[rimColor.id] &&
    rimFinish === rimColor.defaultFinish
      ? visual.preRenderedFinishes[rimColor.id]
      : isOriginalBody &&
        !visual.preRenderedFinishes &&
        rimColor.id === 'metallic-silver' &&
        rimFinish === 'gloss'
      ? visual.baseImage
      : null;

  const [src, setSrc] = useState<string>(immediateSrc ?? visual.baseImage);
  const [isRendering, setIsRendering] = useState<boolean>(!immediateSrc);

  useEffect(() => {
    if (immediateSrc) {
      setSrc(immediateSrc);
      setIsRendering(false);
      return;
    }

    let cancelled = false;
    setIsRendering(true);

    renderBikeCustomization(
      generation.id,
      visual,
      rimColor,
      rimFinish,
      bodyColor,
      bodyFinish
    )
      .then((url) => {
        if (!cancelled) {
          setSrc(url);
          setIsRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSrc(visual.baseImage);
          setIsRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [generation, visual, rimColor, rimFinish, bodyColor, bodyFinish, immediateSrc]);

  return { src, isRendering };
}
