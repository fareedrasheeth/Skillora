import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { searchSupport } from '../searchSupport';
import './SupportSearch.css';

function SupportSearch({ navigation, data, onNavigate, onResult, onClose }) {
  const dialog = useRef(null);
  const list = useRef(null);
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const results = searchSupport(query, navigation, data);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  useEffect(() => {
    if (active < 0) list.current.scrollTop = 0;
    else list.current.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);

  function choose(result) {
    dialog.current.close();
    if (result.item) onResult(result);
    else onNavigate[result.page]();
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing || !results.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[Math.max(0, active)]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const last = results.length - 1;
      if (event.key === 'ArrowDown') setActive(active === last ? 0 : active + 1);
      else setActive(active <= 0 ? last : active - 1);
    }
  }

  return (
    <dialog ref={dialog} className="support-search" aria-label="Search support" closedby="any" onClose={onClose}>
      <div className="support-search-field">
        <Search size={20} />
        <input
          role="combobox"
          aria-label="Search support"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          placeholder="Search support"
          value={query}
          onKeyDown={handleKey}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(-1);
          }}
        />
        <button type="button" aria-label="Close search" onClick={() => dialog.current.close()}>
          <X size={21} />
        </button>
      </div>
      <h2 id={`${id}-title`} aria-live="polite">
        {query.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : 'Quick actions'}
      </h2>
      <ul ref={list} id={id} role="listbox" aria-labelledby={`${id}-title`}>
        {results.map((result, index) => {
          const Icon = navigation.find(({ label }) => label === result.page).icon;
          return (
            <li
              key={`${result.page}-${result.item?.id}-${result.item?.status}`}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              onClick={() => choose(result)}
            >
              <span className="search-result-icon"><Icon size={22} /></span>
              <span className="search-result-body">
                <span className="search-result-label">
                  {result.label}
                  {result.detail && <small>{result.detail}</small>}
                </span>
                <ChevronRight size={20} />
              </span>
            </li>
          );
        })}
      </ul>
      {!results.length && <p>Try a ticket ID, requester name, article or template title.</p>}
    </dialog>
  );
}

export default SupportSearch;
