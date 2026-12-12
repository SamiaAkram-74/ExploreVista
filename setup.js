// Create local demo credentials only when no .env exists.
const fs=require('node:fs');const {randomBytes}=require('node:crypto');const {spawnSync}=require('node:child_process');
if(!fs.existsSync('.env')){const password='EV-'+randomBytes(12).toString('hex');fs.writeFileSync('.env',`PORT=3000\nNODE_ENV=development\nJWT_SECRET=${randomBytes(32).toString('hex')}\nADMIN_EMAIL=admin@explorevista.test\nADMIN_PASSWORD=${password}\n`,{mode:0o600});console.log('Admin email: admin@explorevista.test\nAdmin password: '+password+'\nSaved in .env. Keep private.');}
const result=spawnSync(process.execPath,['seed.js'],{stdio:'inherit'});process.exitCode=result.status??1;
