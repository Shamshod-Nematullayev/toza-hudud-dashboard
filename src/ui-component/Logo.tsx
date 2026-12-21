import { CSSProperties } from 'react';
import logo from 'assets/images/logo.png';
import useCustomizationStore from 'store/customizationStore';
/**
 * if you want to use image instead of <svg> uncomment following.
 *
 * import logoDark from 'assets/images/logo-dark.svg';
 * import logo from 'assets/images/logo.svg';
 *
 */

// ==============================|| LOGO SVG ||============================== //

export interface LogoProps {
  style?: CSSProperties;
  imgSize?: number | string;
}

const Logo = ({ style, imgSize }: LogoProps) => {
  const { mode } = useCustomizationStore().customization;

  return (
    /**
     * if you want to use image instead of svg uncomment following, and comment out <svg> element.
     *
     *
     */
    <h2
      style={{
        display: 'flex',
        alignItems: 'center',
        color: mode === 'dark' ? '#50cd89' : '#00512f',
        fontSize: '1.5rem',
        ...style
      }}
    >
      <img src={logo} alt="Berry" width={imgSize || '50'} />
      GreenZone
    </h2>
  );
};

export default Logo;
