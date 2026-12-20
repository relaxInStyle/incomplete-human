# Histone H3 and TET enzymes

Open the [nucleosome](http://127.0.0.1:8711/?histones). Rotate the structure, hide DNA and isolate the two H3 copies. Compare K4, K9 and K27 on the numbered [mature H3.1 tail](https://www.uniprot.org/uniprotkb/P68431/entry). The positions count amino acids. Both copies lack resolved coordinates for all three sites in [3AFA](https://www.rcsb.org/structure/3AFA).

Compare H3K4me3 and H3K27me3. How does the interpretation change when the same modification occurs at a different position? A clock link identifies a matching description. A sample would need separate measurements to establish occupancy and transcription.

Open the [TET family](http://127.0.0.1:8711/?histones#TET1). Compare the three proteins and follow their genome links. [TET enzymes](https://pmc.ncbi.nlm.nih.gov/articles/PMC9756640/) oxidize methylated DNA cytosine. [Lysine demethylases](https://www.nature.com/articles/emm201757) remove methyl groups from histone lysines.

## Local setup

Run `python scripts/nucleosome.py` before building the web app. It reads an optional local `data/private/3afa.pdb` or downloads the PDB file from RCSB. The ignored web asset contains the source digest and coordinates of protein alpha carbons and DNA sugar C1′ atoms. Curves and connecting rungs are illustrative. Text and sequence navigation work without the asset.

Refresh the [genome and optional clock links](GENOME.md) to include TET1, TET2 and TET3. The genome script accepts `--reuse-release` to reuse cached genes from the same Ensembl release. Keep all generated data local. Independent scientific review is pending.
