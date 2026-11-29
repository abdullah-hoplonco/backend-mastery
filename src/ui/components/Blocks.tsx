import { useState } from 'react';
import type { Block } from '../../content/schema';
import { ArtifactView } from './ArtifactView';
import { DiagramView } from './Diagram';
import { RichText } from './RichText';
import { MetricView, TraceView } from './Telemetry';

export function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case 'p':
      return (
        <p>
          <RichText text={block.text} />
        </p>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag>
          {block.items.map((it, i) => (
            <li key={i}>
              <RichText text={it} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'notice':
      return (
        <div className={`notice notice--${block.level}`} role={block.level === 'warning' ? 'alert' : 'note'}>
          <span className="notice__label">{block.level.toUpperCase()}</span>
          <span className="notice__text">
            <RichText text={block.text} />
          </span>
        </div>
      );
    case 'diagram':
      return <DiagramView id={block.diagramId} caption={block.caption} />;
    case 'artifact':
      return <ArtifactView artifact={block.artifact} />;
    case 'table':
      return (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col">
                    <RichText text={h} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>
                      <RichText text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'ask':
      return <Ask question={block.question} answer={block.answer} />;
    case 'metric':
      return <MetricView chart={block.chart} />;
    case 'trace':
      return <TraceView title={block.title} spans={block.spans} />;
  }
}

function Ask({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ask">
      <p className="ask__q">
        <span className="label">Think first</span>
        <RichText text={question} />
      </p>
      {open ? (
        <p className="ask__a">
          <RichText text={answer} />
        </p>
      ) : (
        <button type="button" className="btn-secondary" onClick={() => setOpen(true)}>
          Show the answer
        </button>
      )}
    </div>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </>
  );
}
