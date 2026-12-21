// material-ui
import Skeleton, { SkeletonProps } from '@mui/material/Skeleton';

type ImagePlaceholderProps = SkeletonProps;

// ==============================|| SKELETON IMAGE CARD ||============================== //

const ImagePlaceholder = ({ ...others }: ImagePlaceholderProps) => <Skeleton variant="rectangular" {...others} animation="wave" />;

export default ImagePlaceholder;
