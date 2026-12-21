import { ComponentType, LazyExoticComponent, Suspense } from 'react';

// project imports
import Loader from './Loader';

// ==============================|| LOADABLE - LAZY LOADING ||============================== //

const Loadable =
  <P extends object>(Component: ComponentType<P> | LazyExoticComponent<ComponentType<P>>) =>
  (props: P) => {
    const LazyComponent = Component as ComponentType<P>;
    return (
      <Suspense fallback={<Loader />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };

export default Loadable;
