import type {MetadataRoute} from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'براند — سوق الملابس السوري (تجريبي)',
    short_name: 'براند',
    description: 'منصة تجريبية ببيانات وهمية — Fictional demo marketplace',
    start_url: '/ar',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: '#faf7f2',
    theme_color: '#0d5c4d',
    icons: [],
  };
}
