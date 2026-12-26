export function startSignatureMotion(opts?: {
  scene?: 'orbit' | 'radar' | 'field' | 'pass';
  colors?: string[];
  light?: boolean;
  only?: string | null;
  strength?: number;
  reveal?: string | null;
  tilt?: string | null;
}): () => void;
