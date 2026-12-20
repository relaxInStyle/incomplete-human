# Chromatin accessibility

Open [COL1A1](http://127.0.0.1:8711/?access#COL1A1) and compare both NHDF-Ad DNase replicates at the gold line. Click a peak for its full interval and visible overlaps. Use the H3 links to review modifications, or compare [TET2](http://127.0.0.1:8711/?access#TET2). The address records the gene, window radius and center offset in bases. Track filters apply to inspection and BED export.

## Reproduce the local view

Prepare the [genome](GENOME.md), run `python scripts/accessibility.py` from the repository root, then rebuild the web app. The importer reads or downloads eleven compressed UCSC files in ignored local storage. It checks each against [source fingerprints](../scripts/accessibility_sources.json) before extracting any tracks for display. If a source changes, review the assembly, annotations and data release before updating its fingerprint. Set IHP_ACCESS_CHECK=1 for the local data browser test.

The [UW DNase archive](https://hgdownload.soe.ucsc.edu/goldenPath/hg19/encodeDCC/wgEncodeUwDnase/) supplies narrow peaks from adult dermal and foreskin fibroblasts. The [Broad archive](https://hgdownload.soe.ucsc.edu/goldenPath/hg19/encodeDCC/wgEncodeBroadHistone/) supplies six NHDF-Ad histone broadPeak files. See [Thurman et al.](https://pubmed.ncbi.nlm.nih.gov/22955617/) for DNase mapping and [ENCODE](https://doi.org/10.1038/s41586-020-2493-4) for wider context. Related [dermal RNA](https://www.encodeproject.org/experiments/ENCSR000CUH/) is an external comparison only.

## Interpretation and review

The 30 nuclear genes use hg19 RefGene on their expected chromosomes. The first NM_ accession in lexical order provides a reproducible example, with no claim of dominant isoform. The anchor in BED coordinates is txStart on plus and txEnd minus one on minus. Windows include the anchor and up to 10,000 bases either side. Intersections require at least one shared base. BED export retains full source bounds even when clipped on screen. The GRCh38 explorer is linked by symbol without coordinate conversion.

Broad intervals may encompass several genes. Replicates remain separate. Peak widths and counts do not quantify relative activity. Missing calls cannot establish closure. Donor matching, co-occurrence in single cells, expression, methylation, TET activity and age effects remain unverified. Independent review should check anchor choice and assay comparability before scientific use.
