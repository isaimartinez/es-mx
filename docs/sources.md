# Sources

Where each official rule comes from. All were read on 2026-12-23. If something is not confirmed here, it is not implemented.

| Topic | Confirmed | Still missing |
| --- | --- | --- |
| Rest days | The nine cases of the law, and the years of part VII | Local election days, which each state sets |
| CURP | Structure and format | The formula of the check digit |
| RFC | Format, for people and companies | The formula of the check digit |
| Phone | 10 digits, country code 52 | Nothing |
| Postal code | 5 digits | Which codes exist |

## Mandatory rest days

[Ley Federal del Trabajo](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf), article 74. The text in force, with its last reform published on 2026-05-14.

| Part | Day |
| --- | --- |
| I | January 1 |
| II | First Monday of February, for February 5 |
| III | Third Monday of March, for March 21 |
| IV | May 1 |
| V | September 16 |
| VI | Third Monday of November, for November 20 |
| VII | October 1, every six years, when the federal executive changes |
| VIII | December 25 |
| IX | The day that federal and local election laws set, for ordinary elections |

- Part VII changed on [2024-09-30](https://gaceta.diputados.gob.mx/PDF/66/2024/sep/DOF30sep2024-Art74LeyFedTrabajo.pdf). It used to be December 1, so older lists are wrong.
- Part VII says "every six years" but not which ones. [Article 83 of the Constitution](https://www.diputados.gob.mx/LeyesBiblio/pdf/CPEUM.pdf), in the text with its last reform published on 2026-10-07, starts each term on October 1 and makes it last six years. A transitory article of the 2014-02-10 reform ends the previous term on September 30, 2024. So the years are 2024, 2030, 2036 and so on.
- Part IX cannot be calculated from the date alone. The library will say so instead of guessing.
- "El puente" is not in the law. It is how people use the days that fall on a Monday.

## CURP

| Source | What it confirms |
| --- | --- |
| [Instructivo Normativo, DOF 2018-06-18](https://sidof.segob.gob.mx/notas/docFuente/5526717) | The 18 positions, one by one |
| [Its modification, DOF 2021-10-18](https://sidof.segob.gob.mx/notas/docFuente/5632965) | It is the last change found |
| [Rules for assigning the CURP, 2021-10-22](https://www.gob.mx/cms/uploads/attachment/file/681698/reglas_para_la_ejecucion_de_los_procedimientos_asignacion_de_la_curp.pdf) | Positions 17 and 18, on page 14 |
| [SAT schema `tdCFDI.xsd`, type `t_CURP`](http://www.sat.gob.mx/sitio_internet/cfd/tipoDatos/tdCFDI/tdCFDI.xsd) | A regular expression for the format, with the state codes |

- **Position 17:** 0 to 9 for people born up to 1999-12-31, and A to J for people born from 2000-01-01. SAT's expression accepts any letter, so ours can be stricter.
- **Position 18:** always a digit, "asignado por la aplicación de un algoritmo". **None of these documents gives the algorithm.**
- **The sources disagree on position 11.** The Instructivo lists only H and M, and SAT's expression also accepts X. The library will accept X, because rejecting a valid CURP is worse.

## RFC

| Source | What it confirms |
| --- | --- |
| [SAT schema `tdCFDI.xsd`, types `t_RFC_PF` and `t_RFC_PM`](http://www.sat.gob.mx/sitio_internet/cfd/tipoDatos/tdCFDI/tdCFDI.xsd) | A regular expression for each: 13 characters for a person and 12 for a company |
| [SAT technical specification, February 2021](https://www.sat.gob.mx/cs/Satellite?blobcol=urldata&blobkey=id&blobtable=MungoBlobs&blobwhere=1461174992692&ssbinary=true) | The last three characters: two for people with the same name, and a check digit |

- The check digit is 0 to 9 or A.
- **Its formula was found only on unofficial sites.** They describe a modulo 11 and cite a SAT reply to a transparency request, which was not found.

## Phone numbers

[Plan Técnico Fundamental de Numeración, DOF 2018-05-11](https://dof.gob.mx/nota_detalle_popup.php?codigo=5522388), in force since 2019-08-03.

- The national number has 10 digits (definition 2.34), and Mexico's country code is 52 (definition 2.6).
- The plan removed the prefixes 01, 044 and 045, and the 1 that went after 52 in calls from abroad to a mobile.

## Postal code

[Norma Técnica sobre Domicilios Geográficos, DOF 2024-11-22](https://sidof.segob.gob.mx/notas/docFuente/5743561), article 3, part VI, and component 7 of the address.

- It is a "clave numérica compuesta por cinco dígitos, asignada por el Servicio Postal Mexicano".
- The same document says to write it with "C.P.".
- It does not say which codes exist, or what each digit means, so only the 5 digits are checked.
