// material-ui
import MuiAvatar, { AvatarProps as MuiAvatarProps } from '@mui/material/Avatar';
import { SxProps, Theme } from '@mui/material/styles';
import { SystemStyleObject } from '@mui/system';

// ==============================|| AVATAR ||============================== //

export interface AvatarProps extends Omit<MuiAvatarProps, 'color'> {
  color?: string;
  outline?: boolean;
  size?: 'badge' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | (string & {});
  sx?: SxProps<Theme>;
}

const Avatar = ({ color, outline, size, sx, ...others }: AvatarProps) => {
  const colorSX: SystemStyleObject<Theme> = color && !outline ? { color: 'background.paper', bgcolor: `${color}.main` } : {};
  const outlineSX: SystemStyleObject<Theme> = outline
    ? {
        color: color ? `${color}.main` : 'primary.main',
        bgcolor: 'background.paper',
        border: '2px solid',
        borderColor: color ? `${color}.main` : 'primary.main'
      }
    : {};
  let sizeSX: SystemStyleObject<Theme> = {};
  switch (size) {
    case 'badge':
      sizeSX = { width: 28, height: 28 };
      break;
    case 'xs':
      sizeSX = { width: 34, height: 34 };
      break;
    case 'sm':
      sizeSX = { width: 40, height: 40 };
      break;
    case 'lg':
      sizeSX = { width: 72, height: 72 };
      break;
    case 'xl':
      sizeSX = { width: 82, height: 82 };
      break;
    case 'md':
      sizeSX = { width: 60, height: 60 };
      break;
    default:
      sizeSX = {};
  }

  return (
    <MuiAvatar
      sx={[
        colorSX,
        outlineSX,
        sizeSX,
        ...(Array.isArray(sx) ? sx : sx ? [sx as SystemStyleObject<Theme> | ((theme: Theme) => SystemStyleObject<Theme>)] : [])
      ]}
      {...others}
    />
  );
};

export default Avatar;
