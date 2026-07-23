// path: packages/core/src/shared/logger.ts

export function info(message: string) {
    console.log(message);
}

export function success(message: string) {
    console.log(`✓ ${message}`);
}

export function error(message: string) {
    console.error(`✗ ${message}`);
}