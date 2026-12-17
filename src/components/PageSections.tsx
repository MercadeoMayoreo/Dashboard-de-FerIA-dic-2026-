                notes: o.otherDetails
              }))}
              unitMode={unitMode}
              onToggleUnit={onToggleUnit}
            />
          </div>
        )}

        {analytics.futureResources.hasData && (
          <div className="lg:col-span-6">
            <HorizontalBarList
              title="Recursos posteriores al evento"
              validCount={analytics.futureResources.validRespondents}
              items={analytics.futureResources.options.map((o) => ({
                label: o.option,
                count: o.count,
                pct: o.pctOfValidRespondents,
                notes: o.otherDetails
              }))}
              unitMode={unitMode}
              onToggleUnit={onToggleUnit}
            />
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 mb-3">
            <h3 className="text-xs font-bold text-neutral-700">
              Análisis temático de sugerencias abiertas
            </h3>
            <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
              {formatColaboradores(suggestions.length)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {themes.map((t) => (
              <div key={t.label} className="border border-neutral-200 rounded-lg p-3 bg-neutral-50/50">
                <div className="text-xs font-semibold text-neutral-700">{t.label}</div>
                <div className="text-lg font-bold text-neutral-700 mt-1">
                  {t.count}{" "}
                  <span className="text-xs font-normal text-neutral-500">({t.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {actionRows.length > 0 && (
        <div className="bg-white border border-neutral-200 rounded-xl p-4 overflow-x-auto shadow-xs">
          <h3 className="text-xs font-bold text-neutral-700 border-b border-neutral-100 pb-2.5 mb-3">
            Hallazgos, oportunidades y acciones para próximas ediciones
          </h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] text-neutral-500">
                <th className="py-2 pr-3">Hallazgo</th>
                <th className="py-2 pr-3">Oportunidad</th>
                <th className="py-2">Acción propuesta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {actionRows.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 font-medium text-neutral-700">{item.hallazgo}</td>
                  <td className="py-2.5 pr-3 text-neutral-600">{item.oportunidad}</td>
                  <td className="py-2.5 text-neutral-600">{item.accion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-white border border-neutral-200 rounded-xl p-4 overflow-x-auto shadow-xs">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 mb-3">
          <h3 className="text-xs font-bold text-neutral-700">
            Respuestas originales
          </h3>
          <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
            {formatColaboradores(openResponses.length)}
          </span>
        </div>
        {openResponses.length === 0 ? (
          <p className="text-xs text-neutral-500">Sin respuestas abiertas registradas.</p>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] text-neutral-500">
                <th className="py-2 pr-3">Participante</th>
                <th className="py-2 pr-3">Modalidad</th>
                <th className="py-2 pr-3">Cómo desarrollar próximas</th>
                <th className="py-2">Sugerencia de mejora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {openResponses.map((r, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-3 text-neutral-500">Encuestado {idx + 1}</td>
                  <td className="py-2 pr-3 font-semibold text-neutral-700">{r.participacionRaw}</td>
                  <td className="py-2 pr-3 text-neutral-600">
                    {r.formatAns || "-"}
                  </td>
                  <td className="py-2 text-neutral-600">{r.suggestionAns || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
