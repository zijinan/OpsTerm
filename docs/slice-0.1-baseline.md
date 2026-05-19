# Slice 0.1 Baseline Report

Date: 2026-05-18

## Scope

Slice 0.1 verifies the local dependency installation and baseline checks for the Electerm fork on Windows.

## Environment

- OS: Windows
- Node.js: `v24.15.0`
- npm: `11.12.1`
- npm project config: `legacy-peer-deps=true`

## Commands Run

```powershell
node -v
npm -v
npm config set legacy-peer-deps true --location=project
npm i
npm i --ignore-scripts --no-audit
npm run lint
npm run test-unit-ci
Get-Service ssh-agent
```

## Results

### Dependency Install

Initial `npm i` did not complete because `node-pty` failed to build on Windows:

```text
MSB8040: This project requires Spectre-mitigated libraries.
```

The machine already had Python and Visual Studio 2022 BuildTools available, but the required Spectre-mitigated MSVC libraries were missing.

The missing Visual Studio component was installed with the Visual Studio Installer:

```text
Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre
```

After installation, the Spectre libraries are present at:

```text
C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\14.44.35207\lib\spectre
```

Then normal dependency installation succeeded:

```powershell
npm i
```

`node-pty` and `@serialport/bindings-cpp` rebuilt successfully through `electron-rebuild`.

### Lint

`npm run lint` passes after making the lint script cross-platform:

```text
standard --verbose
```

### Unit CI

`npm run test-unit-ci` now passes:

```text
tests 15
pass 15
fail 0
```

The Windows `ssh-agent` service was enabled intentionally and started:

```text
Name      : ssh-agent
Status    : Running
StartType : Manual
```

The test helper was updated to use the Windows OpenSSH named pipe (`\\.\pipe\openssh-ssh-agent`) instead of expecting Unix-style `ssh-agent -s` output. The helper removes only the test key it added and does not clear the user's agent.

After the test run, `ssh-add -l` reported no identities.

### Audit

`npm audit --audit-level=high` reports one high severity advisory:

```text
glob 10.2.0 - 10.4.5
GHSA-5j98-mcp5-4vw2
via stylus/node_modules/glob
```

No automatic `npm audit fix` was applied because it may change the dependency tree. Track this as a dedicated dependency-security task.

## Required Local Fixes

### Native Build Fix

Installed the Visual Studio Build Tools component:

```text
Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre
```

Normal install now succeeds:

```powershell
npm i
```

If Electron native modules need rebuilding later:

```powershell
npm run postinstall
```

### ssh-agent Test Fix

Enabled and started the Windows OpenSSH Authentication Agent service:

```powershell
Set-Service ssh-agent -StartupType Manual
Start-Service ssh-agent
npm run test-unit-ci
```

This changes local Windows service state, and it was done intentionally for this workstation.

## Security Notes

- No real password, private key, token, sync credential, or AI key was created.
- No `.env` file was created.
- The temporary ssh-agent test key was removed; the agent reports no identities afterward.
- The audit finding was recorded but not auto-fixed.
- The normal app runtime is ready for Slice 0.2 startup verification.
