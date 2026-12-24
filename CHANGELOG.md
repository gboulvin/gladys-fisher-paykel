# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.
- A Fisher & Paykel server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-04

### Added

- First version of the Fisher & Paykel integration, created from the Gladys JavaScript template.
- Cloud client and one read-only device per appliance (running, door, remaining time, cycle).
- Scene triggers `cycle_finished` and `appliance_offline`, scene action `refresh_appliances`, and the `appliances_status` dashboard widget.
- Descriptions and manifest texts in English, French, German and Spanish.

### Removed

- The template demo devices, the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-fisher-paykel/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-fisher-paykel/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-fisher-paykel/releases/tag/v1.1.0
