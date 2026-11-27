import type {NextConfig} from 'next';
const config:NextConfig={devIndicators:false,distDir:process.env.WEDDING_DEV?'.next-dev':'.next',typescript:{tsconfigPath:process.env.WEDDING_DEV?'tsconfig.dev.json':'tsconfig.json'},experimental:{cpus:2}};
export default config;
