# From skin to DNA

This local teaching preview uses a schematic cell, a human reference assembly and optional annotations from a local clock catalog. They do not represent a single measured person or sample. Independent content review is pending.

## Guided tour

1. Open [Dermis](http://127.0.0.1:8711/#dermis). Compare the tissue with the fibroblast that lives within it. Select each structure and expand **How it works**.
2. Select **Nucleus**, then **Look inside nucleus**. Rotate the illustration. The strands represent chromatin and the gold body represents the nucleolus. Colors, counts and positions are illustrative.
3. Choose **Genome**. Locate COL1A1 on chromosome 17 and compare it with COL1A2 on chromosome 7. See [MedlinePlus on type I collagen](https://medlineplus.gov/genetics/gene/col1a1/).
4. Select a base to see its partner. The display uses 60 bases of the forward reference starting at the lower gene coordinate, including for reverse-strand genes. This is not a complete gene, transcript or methylation track.
5. Select chromosome 6 for ELOVL2. [Garagnani et al.](https://pubmed.ncbi.nlm.nih.gov/23061750/) measured whole blood. Consider what independent evidence would be needed to interpret an association in skin. An exact feature annotation is not evidence of causation.
6. Open a clock and follow a gene link back. For comparison, select MT to visit the [mitochondrial genome](https://medlineplus.gov/genetics/chromosome/mitochondrial-dna/).

## Local preparation

Follow [local setup](LOCAL.md). From the repository root run `python scripts/genome_reference.py` to request the small [UCSC hg38 cytoband table](https://hgdownload.soe.ucsc.edu/goldenPath/hg38/database/cytoBandIdeo.txt.gz), [Ensembl gene records](https://rest.ensembl.org/documentation/info/symbol_lookup) and [sequence windows](https://rest.ensembl.org/documentation/info/sequence_region). It records the Ensembl release and versioned identifiers. A later refresh can change annotations. Keep a private snapshot to reproduce an earlier view.

After [clock setup](CLOCKS.md), optionally use the same LongevityClaw Python interpreter to run `-I -B scripts/clock_gene_links.py PATH_TO_CLOCKSdata`. The adapter retains only source annotations with exact matching gene symbols. No coefficients or donor measurements are required. The API checks the active clock file checksum before serving links. A feature symbol is not a verified genomic location. Missing links can reflect the limited teaching selection or the source annotation method.

Both outputs are ignored under data/private. Keep the service on loopback. No upstream files are bundled. Set IHP_GENOME_CHECK=1 when running the installed-data browser checks. The map covers 24 nuclear reference sequences and an MT example. UCSC intervals are zero-based, half-open. Gene and sequence coordinates use 1-based inclusive GRCh38 coordinates. The chromosome marker shows the lower coordinate, not the physical width of a gene.
