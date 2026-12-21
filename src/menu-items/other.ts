// assets
import { IconBrandChrome, IconHelp, Icon } from '@tabler/icons-react';

// constant
const icons = { IconBrandChrome, IconHelp };

// ==============================|| SAMPLE PAGE & DOCUMENTATION MENU ITEMS ||============================== //

export interface OtherMenuItem {
  id: string;
  title?: string;
  type: 'group' | 'collapse' | 'item';
  url?: string;
  icon?: Icon;
  breadcrumbs?: boolean;
  external?: boolean;
  target?: boolean;
  children?: OtherMenuItem[];
}

const other: OtherMenuItem = {
  id: 'sample-docs-roadmap',
  type: 'group',
  children: [
    {
      id: 'sample-page',
      title: 'Sample Page',
      type: 'item',
      url: '/sample-page',
      icon: icons.IconBrandChrome,
      breadcrumbs: false
    },
    {
      id: 'documentation',
      title: 'Documentation',
      type: 'item',
      url: 'https://codedthemes.gitbook.io/berry/',
      icon: icons.IconHelp,
      external: true,
      target: true
    }
  ]
};

export default other;
