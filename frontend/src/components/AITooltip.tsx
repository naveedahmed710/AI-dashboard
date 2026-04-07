import { useState, useRef, useEffect } from 'react';

const GLOSSARY: Record<string, string> = {
  LLM: 'Large Language Model — a neural network trained on vast text data to understand and generate human language.',
  RAG: 'Retrieval-Augmented Generation — augments LLM responses by fetching relevant documents from a knowledge base at inference time.',
  RLHF: 'Reinforcement Learning from Human Feedback — a technique to align LLMs with human preferences by training a reward model on human ratings.',
  LoRA: 'Low-Rank Adaptation — a parameter-efficient fine-tuning method that injects trainable low-rank matrices into transformer layers.',
  MoE: 'Mixture of Experts — a model architecture that routes tokens to a subset of specialized "expert" sub-networks, enabling large capacity at low inference cost.',
  SFT: 'Supervised Fine-Tuning — training a pretrained model on labeled examples to adapt it to a specific task.',
  PEFT: 'Parameter-Efficient Fine-Tuning — techniques (LoRA, adapters, prefix tuning) that fine-tune a small fraction of model parameters.',
  KV: 'Key-Value Cache — stores intermediate attention key/value computations to speed up autoregressive decoding.',
  'Context Window': 'The maximum number of tokens an LLM can process in a single forward pass (input + output combined).',
  Tokenizer: 'A component that splits text into tokens (subwords/characters) and maps them to integer IDs for the model.',
  'Prompt Engineering': 'The practice of crafting inputs to LLMs to elicit desired outputs without modifying model weights.',
  'Chain-of-Thought': 'A prompting technique where the model is asked to reason step-by-step before giving a final answer.',
  Hallucination: 'When an LLM generates plausible-sounding but factually incorrect or nonsensical content.',
  Embedding: 'A dense vector representation of text (or other data) capturing semantic meaning in a continuous space.',
  'Fine-tuning': 'Updating a pretrained model\'s weights on a domain-specific dataset to improve performance on target tasks.',
  Quantization: 'Reducing model weight precision (e.g. FP32 → INT4) to decrease memory usage and speed up inference.',
  Perplexity: 'A metric measuring how well a language model predicts a text sample; lower perplexity = better fit.',
  'Flash Attention': 'An efficient attention algorithm that reduces memory usage and speeds up attention computation via tiling.',
  'Token': 'The basic unit processed by LLMs — roughly a word or subword piece (e.g. GPT-4 uses ~4 chars/token for English).',
  MMLU: 'Massive Multitask Language Understanding — a benchmark testing knowledge across 57 academic subjects.',
  HumanEval: 'A coding benchmark measuring a model\'s ability to generate correct Python functions from docstrings.',
  'vLLM': 'A high-throughput LLM serving engine using PagedAttention for efficient memory management.',
  'VRAM': 'Video RAM — GPU memory used to store model weights and activations during inference or training.',
  'H100': 'NVIDIA\'s flagship data center GPU, the standard for large-scale LLM training and inference.',
  'A100': 'NVIDIA\'s previous-gen data center GPU, widely used for LLM training and inference.',
};

interface AITooltipProps {
  term: string;
  children?: React.ReactNode;
}

export default function AITooltip({ term, children }: AITooltipProps) {
  const definition = GLOSSARY[term];
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<'top' | 'bottom'>('top');
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (visible && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setPosition(rect.top < 120 ? 'bottom' : 'top');
    }
  }, [visible]);

  if (!definition) return <span>{children || term}</span>;

  return (
    <span className="relative inline-flex items-center">
      <span
        ref={ref}
        className="cursor-help border-b border-dashed border-violet-500/50 text-violet-300 hover:text-violet-200 transition-colors"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
        tabIndex={0}
        role="tooltip"
        aria-describedby={`tooltip-${term}`}
      >
        {children || term}
      </span>
      {visible && (
        <span
          id={`tooltip-${term}`}
          role="tooltip"
          className={`absolute z-50 left-0 w-72 bg-zinc-800 border border-zinc-700 rounded-lg p-3 shadow-xl text-xs text-zinc-300 leading-relaxed pointer-events-none ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <span className="font-semibold text-violet-300 block mb-1">{term}</span>
          {definition}
        </span>
      )}
    </span>
  );
}

export { GLOSSARY };
