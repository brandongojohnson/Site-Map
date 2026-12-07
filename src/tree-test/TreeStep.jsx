import React, { useEffect, useRef, useState } from 'react';
import { parseIndentedTree, countNodes, nodeUid } from './treeTestUtils';
import './WizardShell.css';
import './TreeComponents.css';

// Shared "build the hierarchy" step for both the quick-test and shareable
// setup wizards. The tree is built from cards — one per page, nested by depth —
// instead of typing indented text. The parent still holds the tree as indented
// text (treeText), so the rest of the wizard is unchanged; the card editor keeps
// its own tree (with stable ids) and writes the text back on every edit.

const cleanTitle = (t) => t.replace(/\s+/g, ' ').trim() || 'Untitled';
const toText = (node, depth = 0) => (node
  ? [`${'  '.repeat(depth)}${cleanTitle(node.title)}`, ...(node.children || []).map((c) => toText(c, depth + 1))].join('\n')
  : '');

const mapNode = (node, id, fn) => {
  if (node.id === id) return fn(node);
  return { ...node, children: node.children.map((c) => mapNode(c, id, fn)) };
};
// edit the children array of the parent that holds `id`
const editParent = (node, id, fn) => {
  const i = node.children.findIndex((c) => c.id === id);
  if (i >= 0) return { ...node, children: fn(node.children, i) };
  return { ...node, children: node.children.map((c) => editParent(c, id, fn)) };
};

const TreeStep = ({ treeText, setTreeText, onImportSitemap, importing, onSample, notice }) => {
  const [tree, setTree] = useState(() => parseIndentedTree(treeText));
  const [focusId, setFocusId] = useState(null);
  const inputRefs = useRef({});

  // Imports / the sample tree replace the text from outside — pick those up.
  useEffect(() => {
    if (toText(tree) !== (treeText || '')) setTree(parseIndentedTree(treeText));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeText]);

  useEffect(() => {
    if (focusId && inputRefs.current[focusId]) {
      inputRefs.current[focusId].focus();
      setFocusId(null);
    }
  }, [focusId, tree]);

  const commit = (next, focus) => {
    setTree(next);
    setTreeText(toText(next));
    if (focus) setFocusId(focus);
  };

  const rename = (id, title) => commit(mapNode(tree, id, (n) => ({ ...n, title })));
  const addChild = (id) => {
    const kid = { id: nodeUid(), title: '', children: [] };
    commit(mapNode(tree, id, (n) => ({ ...n, children: [...n.children, kid] })), kid.id);
  };
  const addSibling = (id) => {
    const sib = { id: nodeUid(), title: '', children: [] };
    commit(editParent(tree, id, (kids, i) => [...kids.slice(0, i + 1), sib, ...kids.slice(i + 1)]), sib.id);
  };
  const remove = (id) => {
    if (tree.id === id) { commit(null); return; }
    commit(editParent(tree, id, (kids, i) => kids.filter((_, k) => k !== i)));
  };
  const move = (id, dir) => commit(editParent(tree, id, (kids, i) => {
    const j = i + dir;
    if (j < 0 || j >= kids.length) return kids;
    const out = [...kids];
    [out[i], out[j]] = [out[j], out[i]];
    return out;
  }));
  const addRoot = () => {
    const root = { id: nodeUid(), title: 'Home', children: [] };
    commit(root, root.id);
  };

  const nodeCount = tree ? countNodes(tree) : 0;

  const renderNode = (node, depth, index, siblings) => (
    <React.Fragment key={node.id}>
      <div style={{ marginLeft: `${depth * 24}px` }} className="tree-node-card tree-builder-card">
        <span className="material-symbols-outlined tree-node-card-icon">{depth === 0 ? 'home' : 'description'}</span>
        <input
          ref={(el) => { inputRefs.current[node.id] = el; }}
          className="tree-builder-input"
          value={node.title}
          placeholder={depth === 0 ? 'Homepage' : 'Page name'}
          onChange={(e) => rename(node.id, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); if (depth === 0) addChild(node.id); else addSibling(node.id); }
          }}
        />
        <div className="tree-builder-actions">
          <button type="button" title="Add a page inside" aria-label="Add a page inside" onClick={() => addChild(node.id)} className="tree-builder-btn">
            <span className="material-symbols-outlined">subdirectory_arrow_right</span>
          </button>
          {depth > 0 && (
            <>
              <button type="button" title="Add a page after" aria-label="Add a page after" onClick={() => addSibling(node.id)} className="tree-builder-btn">
                <span className="material-symbols-outlined">add</span>
              </button>
              <button type="button" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => move(node.id, -1)} className="tree-builder-btn">
                <span className="material-symbols-outlined">keyboard_arrow_up</span>
              </button>
              <button type="button" title="Move down" aria-label="Move down" disabled={index === siblings.length - 1} onClick={() => move(node.id, 1)} className="tree-builder-btn">
                <span className="material-symbols-outlined">keyboard_arrow_down</span>
              </button>
            </>
          )}
          <button type="button" title={depth === 0 ? 'Clear the tree' : 'Delete page'} aria-label={depth === 0 ? 'Clear the tree' : 'Delete page'} onClick={() => remove(node.id)} className="tree-builder-btn is-danger">
            <span className="material-symbols-outlined">delete</span>
          </button>
        </div>
      </div>
      {node.children.map((c, i) => renderNode(c, depth + 1, i, node.children))}
    </React.Fragment>
  );

  return (
    <div>
      <div className="tree-step-col-header">
        <span className="tree-step-col-label">
          {nodeCount} page{nodeCount === 1 ? '' : 's'}
        </span>
        <div className="tree-step-btn-group">
          <button onClick={onImportSitemap} disabled={importing} className="wizard-btn-primary-sm">
            {importing ? 'Importing…' : 'Import Sitemap'}
          </button>
          <button onClick={onSample} className="wizard-btn-outline-sm">
            Sample Tree
          </button>
        </div>
      </div>

      <div className="tree-builder">
        {tree ? (
          renderNode(tree, 0, 0, [tree])
        ) : (
          <button type="button" onClick={addRoot} className="tree-builder-empty">
            <span className="material-symbols-outlined">add</span>
            Add homepage
          </button>
        )}
      </div>
      <p className="tree-step-hint">
        Each card is a page. Use the arrow to add a page inside it, + to add one after it, and press Enter to
        keep adding. The first card is the homepage.
      </p>
      {notice && <p className="tree-step-notice">{notice}</p>}
    </div>
  );
};

export default TreeStep;
