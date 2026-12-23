import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        lib: {
            entry: 'src/index.js',
            fileName: (format) => (format === 'es' ? 'tasks.js' : 'tasks.cjs'),
            formats: ['es', 'cjs'],
        },
        outDir: 'dist',
        minify: 'terser',
    },
    plugins: [{
        name: 'copy-types',
        apply: 'build',
        closeBundle() {
            copyFileSync('src/index.d.ts', 'dist/tasks.d.ts');
            copyFileSync('src/index.d.ts', 'dist/tasks.d.cts');
        },
    }],
});
