import type {NextConfig} from 'next';
import path from 'node:path';
const config:NextConfig={output:"standalone",poweredByHeader:false,transpilePackages:['@cwc/runtime'],outputFileTracingRoot:path.resolve(process.cwd(),'..'),experimental:{cpus:2}};
export default config;
