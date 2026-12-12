---
title: "Homomorphic evaluation and correctness"
slug: "evaluation-correctness"
summary: "A fictional research note used to exercise mathematical notation, technical prose, and local navigation."
date: "2025-03-30T00:45:00Z"
updatedAt: "2025-04-04"
tags: ["HE", "correctness"]
related: ["publications/example-paper", "projects/example-project", "articles/fixture-draft"]
draft: false
---

## Evaluating on ciphertext

Homomorphic evaluation starts with a ciphertext $c \gets \mathsf{Enc}(pk,m)$ and a function $f$. Correctness connects the encrypted computation to its plaintext result. This page uses fictional content for local verification.

$$
\mathsf{Dec}(sk, \mathsf{Eval}(ek, f, c)) = f(m).
$$

## Measuring an advantage

A security experiment gives an adversary $\mathcal{A}$ a challenge. The advantage compares success with the baseline for guessing against a uniform challenge.

$$
\operatorname{Adv}_{\mathcal{A}}(\lambda)=
\left|\Pr\!\left[\mathcal{A}(1^\lambda)=b\right]-\frac{1}{2}\right|.
$$

| Term | Interpretation |
| --- | --- |
| $m \in \mathbb{Z}_q$ | Plaintext |
| $\lambda$ | Security parameter |
| $ek$ | Evaluation key |

## A narrow-screen example

$$
\mathcal{L}(\mathbf{x}) = \sum_{i=1}^{n} x_i y_i + \sum_{j=1}^{n} x_j z_j
+ \sum_{k=1}^{n} x_k w_k + \sum_{\ell=1}^{n} x_\ell v_\ell + \sum_{r=1}^{n} x_r u_r .
$$

```ts
const notation = "$c = Enc(pk, m)$";
const checked = ["encrypt", "evaluate", "decrypt"];
console.log(notation, checked);
```

> Keep implementation and mathematical models distinct.

This example includes a footnote.[^example]

[^example]: This is a local rendering fixture.

![Research terminal social card](/images/social.png)

## References

See the [example publication](/publications/example-paper/) for the local bibliography fixture.
