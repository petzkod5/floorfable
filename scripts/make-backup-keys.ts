import { makeKeys } from "../src/server/backup/encryption.ts";

const { publicKey, privateKey } = await makeKeys();
console.info(`BACKUP_PUBLIC_KEY=${publicKey}\nBACKUP_PRIVATE_KEY=${privateKey}`);
