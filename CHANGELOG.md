# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-04

### Added

- First version of the Fisher & Paykel integration, created from the Gladys JavaScript template.
- Cloud client and one read-only device per appliance (running, door, remaining time, cycle).
- Scene triggers `cycle_finished` and `appliance_offline`, scene action `refresh_appliances`, and the `appliances_status` dashboard widget.
- Descriptions and manifest texts in English, French, German and Spanish.

### Removed

- The template demo devices, the Open-Meteo example and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-fisher-paykel/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-fisher-paykel/releases/tag/v1.1.0
