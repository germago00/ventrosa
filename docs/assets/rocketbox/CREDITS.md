# Credits

The avatars and animations come from the **Microsoft Rocketbox** library (<https://github.com/microsoft/Microsoft-Rocketbox>, archived October 2026), released under the MIT License, Copyright (c) 2020 Microsoft. Its licence is kept unchanged in [LICENSE-ROCKETBOX.md](LICENSE-ROCKETBOX.md).

If you use the avatars in research, the original authors ask you to consider citing their paper:

> Gonzalez-Franco M, et al. (2020). *The Rocketbox Library and the Utility of
> Freely Available Rigged Avatars.* Frontiers in Virtual Reality 1:561558.
> doi:10.3389/frvir.2020.561558

This project is not affiliated with or endorsed by Microsoft. The conversion pipeline, loader and demo in this repository are MIT licensed separately (see [LICENSE](LICENSE)).

Ventrosa uses the jog and sprint cycles from the Quaternius Universal Animation Library, distributed under CC0 1.0 in the [KinemIQ Free Game Animations GLB pack, v1.0](https://github.com/Kinemiq/free-game-animations/releases/tag/v1.0). The clips were baked onto the Rocketbox skeletons using `tools/import-village-runs.mjs`.

The standing, strolling and walking poses use the native Rocketbox captures. The [Avatar Studio pipeline](https://github.com/memoriesrohit/avatar-studio#how-its-made) was reviewed as a reference for preserving native joint orientation when fitting the poses to the current cast.
