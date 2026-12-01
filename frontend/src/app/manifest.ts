import type {MetadataRoute} from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'براند — سوق الملابس السوري',
    short_name: 'براند',
    description: 'سوق سوري للملابس متعدد المتاجر — Multi-vendor Syrian clothing marketplace',
    start_url: '/ar',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: '#faf7f2',
    theme_color: '#0d5c4d',
    icons: [],
  };
}
