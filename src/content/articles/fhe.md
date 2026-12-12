---
title: "Fully Homomorphic Encryption"
slug: "fhe"
summary: "An introduction to correctness in fully homomorphic encryption and the BGV, B/FV, CKKS, and TFHE schemes used in hybrid constructions."
date: "2026-12-12T15:49:00+02:00"
# updatedAt: "2026-01-02T09:30:00+02:00"
tags: ["cryptography", "HE", "HHE", "BGV", "BFV", "CKKS", "TFHE"]
draft: false
# cover: { src: "/images/articles/cover.webp", alt: "Describe the cover" }
# related: ["projects/example-project"]
---

Homomorphic encryption (HE) lets an evaluator compute on ciphertexts and return an encrypted result. This article defines HE and its correctness, then examines four schemes used in hybrid homomorphic encryption (HHE): BGV, B/FV, CKKS, and TFHE.

## Types of homomorphic encryption

**Partially homomorphic encryption (PHE)** supports repeated application of one type of operation, such as addition or multiplication. **Somewhat homomorphic encryption (SHE)** supports both operations within a noise budget, which limits the computations it can evaluate. **Fully homomorphic encryption (FHE)** supports arbitrary circuits, often at a greater computational cost. A *leveled* scheme targets circuits up to a depth fixed at setup, allowing evaluation within that depth without bootstrapping.

Since Gentry’s 2009 construction, HE schemes have been developed for different plaintext types and workloads. BGV and B/FV (also written BFV) offer exact modular arithmetic and can pack integer vectors. CKKS evaluates approximate arithmetic on vectors of real or complex values. TFHE is particularly suited to Boolean circuits, small integers, and lookup-table evaluation. The choice depends on the application’s arithmetic, precision, and evaluation costs. For background and scheme descriptions, see the [Homomorphic Encryption Standard](https://doi.org/10.1007/978-3-030-77287-1_2) and [Gentry’s paper](https://doi.org/10.1145/1536414.1536440).

## General HE definition

A public-key HE scheme is a tuple $\mathtt{HE}=(\mathtt{KeyGen},\mathtt{Enc},\mathtt{Eval},\mathtt{Dec})$.

1. **Key generation.** $\mathtt{KeyGen}(1^\lambda)$ takes a security parameter $\lambda$ and returns the public key $\mathtt{pk}$, secret key $\mathtt{sk}$, and evaluation key $\mathtt{evk}$.
2. **Encryption.** $\mathtt{Enc}(\mathtt{pk},m)$ takes the public key and a message $m$ and returns a ciphertext $c_m$.
3. **Evaluation.** $\mathtt{Eval}(\mathtt{evk},f,(c_{m_1},\ldots,c_{m_n}))$ takes the evaluation key, a supported function $f$, and ciphertexts of the inputs. It returns an evaluated ciphertext $c^f$.
4. **Decryption.** $\mathtt{Dec}(\mathtt{sk},c^f)$ uses the secret key to recover the result $m^f$.

### Correctness

For an exact-arithmetic HE scheme, supported functions and valid messages satisfy

$$
\begin{aligned}
(\mathtt{pk},\mathtt{sk},\mathtt{evk})
  &\gets \mathtt{KeyGen}(1^\lambda),\\
c_{m_i} &\gets \mathtt{Enc}(\mathtt{pk},m_i)
  \quad (1\le i\le n),\\
c^f &\gets \mathtt{Eval}(\mathtt{evk},f,(c_{m_1},\ldots,c_{m_n})),\\
\Pr\!\left[\mathtt{Dec}(\mathtt{sk},c^f)
  \ne f(m_1,\ldots,m_n)\right]
  &\le \operatorname{negl}(\lambda).
\end{aligned}
$$

The probability is over the randomness of the algorithms. In an approximate scheme such as CKKS, correctness bounds the numerical error between the decoded result and the expected value.

## BGV

The Brakerski–Gentry–Vaikuntanathan scheme is based on Ring Learning With Errors (RLWE) in its ring instantiation. It supports exact modular arithmetic. A leveled construction uses a chain of ciphertext moduli $\mathcal{Q}=\{q_0,\ldots,q_L\}$ to manage noise during evaluation. [Brakerski, Gentry, and Vaikuntanathan](https://doi.org/10.1145/2633600).

### Setup

Let $t$ be the plaintext modulus, $n$ the ring degree, and $q_0<\cdots<q_L$ the ciphertext modulus chain. Define

$$
\begin{aligned}
\mathcal{R} &= \mathbb{Z}[X]/(X^n+1),\\
\mathcal{R}_v &= \mathbb{Z}_v[X]/(X^n+1),\\
\mathcal{P} &= \mathcal{R}_t,\qquad
\mathcal{C}_\ell = \mathcal{R}_{q_\ell}^{\,2}.
\end{aligned}
$$

Write $[\,\cdot\,]_q$ for coefficientwise centered reduction modulo $q$, and let $\mathcal{D}_{q_\ell,\sigma}$ denote a discrete Gaussian error distribution reduced modulo $q_\ell$.

### BGV algorithms

1. **Key generation.** Sample a secret $s=\mathtt{sk}$ with ternary coefficients, a uniform $a\in\mathcal{R}_{q_L}$, and an error $e$. The public key is $(b,a)$ with $b=[-as+te]_{q_L}$. For relinearization, a gadget base $B$ gives evaluation-key pairs $(b_j,a_j)$ at the relevant level, with independent uniform $a_j$ and small errors $e_j$, such that $b_j=[-a_js+te_j+B^j s^2]_{q_\ell}$.
2. **Encryption.** Sample a ternary polynomial $u$ and independent errors $e_1,e_2$. Fresh encryption ordinarily starts at level $L$. Using a public key represented at the encryption level $\ell$, output $c=(c_1,c_2)$, where

   $$
   \begin{aligned}
   c_1 &= [bu+te_1+m]_{q_\ell},\\
   c_2 &= [au+te_2]_{q_\ell}.
   \end{aligned}
   $$

3. **Addition.** Add matching components of two ciphertexts at the same level and reduce modulo $q_\ell$.
4. **Multiplication.** Multiply the two ciphertexts as polynomials in the secret key. The temporary ciphertext has three components:

   $$
   \begin{aligned}
   \bar c_1 &= [c_1^{(1)}c_1^{(2)}]_{q_\ell},\\
   \bar c_2 &= [c_1^{(1)}c_2^{(2)}+c_2^{(1)}c_1^{(2)}]_{q_\ell},\\
   \bar c_3 &= [c_2^{(1)}c_2^{(2)}]_{q_\ell}.
   \end{aligned}
   $$

5. **Relinearization.** Decompose $\bar c_3=\sum_j d_j B^j$ modulo $q_\ell$. Use the evaluation-key pairs to absorb the quadratic term into two components:

   $$
   \begin{aligned}
   c_1 &= \left[\bar c_1+\sum_j d_j b_j\right]_{q_\ell},\\
   c_2 &= \left[\bar c_2+\sum_j d_j a_j\right]_{q_\ell}.
   \end{aligned}
   $$

6. **Modulus switching.** To move from $q_\ell$ to the smaller $q_{\ell-1}$, scale coefficients by $q_{\ell-1}/q_\ell$. The BGV rounding step also preserves the required residue modulo the plaintext modulus $t$. This reduces the absolute noise scale and consumes a level in the modulus chain.
7. **Decryption.** Compute $m'=[c_1+c_2s]_{q_\ell}$ and recover $m=[m']_t$ while the noise is within the correctness bound.

## B/FV

The Brakerski/Fan–Vercauteren scheme also supports exact modular arithmetic. Its basic scale-invariant construction uses a fixed ciphertext modulus $q$ during evaluation. The plaintext space is $\mathcal{R}_t$ and the ciphertext space is $\mathcal{R}_q^2$. The plaintext is encoded in the high-order part of the ciphertext phase using $\Delta=\lfloor q/t\rfloor$. [Brakerski](https://eprint.iacr.org/2012/078) and [Fan and Vercauteren](https://eprint.iacr.org/2012/144).

### Scaling and evaluation

1. **Scale up.** Encode $m$ by multiplying it by $\Delta$ before encryption.
2. **Encrypt and add.** Key generation supplies public, secret, and evaluation keys. Encryption embeds $\Delta m$ in the ciphertext phase. Addition is componentwise.
3. **Multiply and relinearize.** Tensoring the ciphertexts produces a quadratic term in the secret key. B/FV also scales and rounds the product to restore the plaintext scale. Relinearization reduces the resulting ciphertext to two components.
4. **Scale down.** Compute the ciphertext phase $m'=[c_1+c_2s]_q$. Multiply by $t/q$, round the coefficients, and reduce modulo $t$:

   $$
   m=\left[\left\lfloor \frac{t}{q}m'\right\rceil\right]_t.
   $$

## CKKS

The Cheon–Kim–Kim–Song scheme supports approximate computation on vectors of real or complex numbers. Like BGV, CKKS uses a chain of ciphertext moduli. Its rescaling procedure manages the scale of encoded values as well as the ciphertext modulus. [Cheon, Kim, Kim, and Song](https://doi.org/10.1007/978-3-319-70694-8_15).

### Encoding and evaluation

Consider a message $\mathbf{z}\in\mathbb{C}^{n/2}$. The canonical embedding identifies the real extension of the degree-$n$ plaintext ring with $\mathbb{C}^{n/2}$ after selecting one coordinate from each conjugate pair. Call this map $\pi$, and write $\Delta$ for the encoding scale.

1. **Encode.** Map the vector to the polynomial lattice by scaling and rounding: $w=\lfloor\Delta\,\pi^{-1}(\mathbf{z})\rceil\in\mathcal{R}$.
2. **Decode.** Recover an approximation of the original vector using $\pi(w/\Delta)$.
3. **Evaluate.** Add ciphertexts at matching levels and compatible scales. Multiplication multiplies their scales, and relinearization reduces the ciphertext size.
4. **Rescale.** For $q_\ell=p_\ell q_{\ell-1}$, divide centered coefficient representatives by $p_\ell$, round, and reduce modulo $q_{\ell-1}$. A ciphertext with scale $S$ then has scale approximately $S/p_\ell$. Decrypt and decode using the resulting scale.

## TFHE

Torus fully homomorphic encryption (TFHE) uses fast bootstrapping to evaluate arbitrary circuits. Its ciphertext types include ordinary Learning With Errors (LWE), generalized LWE (GLWE) over a polynomial ring, and generalized Gentry–Sahai–Waters (GGSW). The external product between GGSW and GLWE ciphertexts supports encrypted selection. [Chillotti et al.](https://eprint.iacr.org/2018/421).

### Ciphertexts and evaluation

Let $\mathbb{T}=\mathbb{R}/\mathbb{Z}$ be the torus. In a discrete representation with modulus $q$ and ring degree $N$, write $\mathcal{R}_{q,N}=\mathbb{Z}_q[X]/(X^N+1)$. A GLWE secret key $\mathbf{s}=(s_1,\ldots,s_k)$ consists of $k$ polynomials with small coefficients. A ciphertext $\mathbf{c}=(\mathbf{a},b)$ consists of $k$ mask polynomials and a body polynomial. The special cases $N=1$ and $k=1$ give an LWE and a ring-LWE ciphertext, respectively.

1. **Key generation and encryption.** In the symmetric GLWE form, sample $\mathbf{s}$, choose a uniform mask $\mathbf{a}$ and a small error $e$, and set $b=\sum_{i=1}^{k}a_i s_i+\operatorname{Encode}(m)+e$ in $\mathcal{R}_{q,N}$. The ciphertext is $(\mathbf{a},b)$.
2. **External product.** Decompose the ciphertext coefficients in a gadget base $\beta$ with $d$ digits. Multiply the resulting row vector by the GGSW ciphertext matrix $\mathbf{G}$. The result is a GLWE ciphertext of the product of the encrypted messages, up to encoding and decomposition error.
3. **Key switching.** Use a switching key containing encryptions of gadget multiples of the old key under the new key $\mathbf{s}'$. Subtract the corresponding linear combination from the input body to obtain a ciphertext of the same encoded message under $\mathbf{s}'$.
4. **Conditional multiplexer.** Given GLWE ciphertexts $\mathbf{c}_0,\mathbf{c}_1$ and a GGSW encryption $\mathbf{B}$ of a bit $b$, compute

   $$
   \operatorname{CMux}(\mathbf{B},\mathbf{c}_0,\mathbf{c}_1)
   =\mathbf{c}_0+\operatorname{ExternalProduct}
      (\mathbf{B},\,\mathbf{c}_1-\mathbf{c}_0).
   $$

   The output encrypts $m_b$ and carries the noise of the constituent operations.

5. **Decryption.** Compute the phase $b-\sum_{i=1}^{k}a_i s_i$ and round to the nearest valid message encoding.

### Bootstrapping

Homomorphic operations increase ciphertext noise. Bootstrapping refreshes a ciphertext so more operations can be evaluated. TFHE uses blind rotation, implemented with a sequence of encrypted selections, to rotate an accumulator according to an encrypted input. In *programmable bootstrapping*, the accumulator encodes a lookup table $L$. Extracting a result after the rotation gives a refreshed ciphertext of $L[m]$ for the supported input domain. [Al Badawi and Polyakov](https://eprint.iacr.org/2023/149) and [Chillotti, Joye, and Paillier](https://eprint.iacr.org/2021/091).

For HHE, the efficiency of evaluating the symmetric cipher and the operations that follow both matter. Cosseron et al. explore that tradeoff through the Elisabeth stream cipher. [Cosseron et al.](https://eprint.iacr.org/2022/180).

## References

1. Craig Gentry. *Fully Homomorphic Encryption Using Ideal Lattices*. STOC, 2009. [DOI](https://doi.org/10.1145/1536414.1536440)
2. Martin Albrecht et al. *Homomorphic Encryption Standard*. In *Protecting Privacy through Homomorphic Encryption*, 2021. [DOI](https://doi.org/10.1007/978-3-030-77287-1_2)
3. Zvika Brakerski, Craig Gentry, and Vinod Vaikuntanathan. *(Leveled) Fully Homomorphic Encryption without Bootstrapping*. [ePrint](https://eprint.iacr.org/2011/277) · [Journal version](https://doi.org/10.1145/2633600)
4. Zvika Brakerski. *Fully Homomorphic Encryption without Modulus Switching from Classical GapSVP*. CRYPTO, 2012. [ePrint](https://eprint.iacr.org/2012/078)
5. Junfeng Fan and Frederik Vercauteren. *Somewhat Practical Fully Homomorphic Encryption*. 2012. [ePrint](https://eprint.iacr.org/2012/144)
6. Jung Hee Cheon, Andrey Kim, Miran Kim, and Yongsoo Song. *Homomorphic Encryption for Arithmetic of Approximate Numbers*. ASIACRYPT, 2017. [DOI](https://doi.org/10.1007/978-3-319-70694-8_15)
7. Ilaria Chillotti, Nicolas Gama, Mariya Georgieva, and Malika Izabachène. *Faster Fully Homomorphic Encryption: Bootstrapping in Less Than 0.1 Seconds*. ASIACRYPT, 2016. [DOI](https://doi.org/10.1007/978-3-662-53887-6_1)
8. Ilaria Chillotti, Nicolas Gama, Mariya Georgieva, and Malika Izabachène. *Faster Packed Homomorphic Operations and Efficient Circuit Bootstrapping for TFHE*. ASIACRYPT, 2017. [ePrint](https://eprint.iacr.org/2017/430)
9. Ilaria Chillotti, Nicolas Gama, Mariya Georgieva, and Malika Izabachène. *TFHE: Fast Fully Homomorphic Encryption over the Torus*. *Journal of Cryptology*, 2020. [ePrint](https://eprint.iacr.org/2018/421)
10. Ilaria Chillotti, Marc Joye, and Pascal Paillier. *Programmable Bootstrapping Enables Efficient Homomorphic Inference of Deep Neural Networks*. CSCML, 2021. [ePrint](https://eprint.iacr.org/2021/091)
11. Ahmad Al Badawi and Yuriy Polyakov. *Demystifying Bootstrapping in Fully Homomorphic Encryption*. 2023. [ePrint](https://eprint.iacr.org/2023/149)
12. Orel Cosseron, Clément Hoffmann, Pierrick Méaux, and François-Xavier Standaert. *Towards Globally Optimized Hybrid Homomorphic Encryption — Featuring the Elisabeth Stream Cipher*. 2022. [ePrint](https://eprint.iacr.org/2022/180)

