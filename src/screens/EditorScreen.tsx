import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Header,
  IconButton,
  Screen,
  Segmented,
  Txt,
} from '@/components';
import { useApplyTheme, useTheme } from '@/hooks';
import { useCustomQuestions, useReports } from '@/store';
import {
  CATEGORY_LABELS,
  DIFFICULTY_CONFIG,
  DIFFICULTY_LABELS,
  type Difficulty,
  type QuestionCategory,
} from '@/types';
import { SPACING } from '@/themes';

const CATEGORY_OPTIONS = (['manga', 'childhood', 'movies', 'openings'] as QuestionCategory[]).map(
  (value) => ({ value, label: CATEGORY_LABELS[value] }),
);
const FILTER_OPTIONS = [
  { value: 'all', label: 'Toutes' },
  ...(['manga', 'childhood', 'movies', 'openings'] as QuestionCategory[]).map((value) => ({
    value: value as string,
    label: CATEGORY_LABELS[value],
  })),
];

const DIFFICULTY_OPTIONS = (Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((value) => ({
  value,
  label: DIFFICULTY_LABELS[value],
  color: DIFFICULTY_CONFIG[value].color,
}));
const LETTERS = ['A', 'B', 'C', 'D'];
const CORRECT_OPTIONS = LETTERS.map((l, i) => ({ value: String(i), label: l }));

export function EditorScreen() {
  useApplyTheme('default');
  const theme = useTheme();
  const { questions, add, update, remove, exportJson, importJson } = useCustomQuestions();

  const {
    reports,
    clear: clearReports,
    exportText: exportReports,
  } = useReports();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<QuestionCategory | 'all'>('all');

  const needle = search.trim().toLowerCase();
  const visible = questions.filter((q) => {
    if (filter !== 'all' && q.category !== filter) return false;
    if (!needle) return true;
    return (
      q.prompt.toLowerCase().includes(needle) ||
      q.options.some((o) => o.toLowerCase().includes(needle))
    );
  });

  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<string | null>(null);

  const onExport = () => {
    void Share.share({
      title: 'Questions KizunaVerse',
      message: exportJson(),
    }).catch(() => undefined);
  };

  const onImport = () => {
    const res = importJson(importText);
    if (res.error) {
      setImportResult(`Erreur : ${res.error}`);
      return;
    }
    setImportResult(
      `${res.added} question(s) ajoutée(s)` +
        (res.skipped > 0 ? `, ${res.skipped} ignorée(s) (doublon ou format invalide).` : '.'),
    );
    setImportText('');
    setImporting(false);
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<QuestionCategory>('manga');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setPrompt('');
    setCategory('manga');
    setDifficulty('easy');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setExplanation('');
    setError(null);
  };

  const setOption = (i: number, text: string) =>
    setOptions((prev) => prev.map((o, idx) => (idx === i ? text : o)));

  const onEdit = (id: string) => {
    const q = questions.find((x) => x.id === id);
    if (!q) return;
    setEditingId(id);
    setPrompt(q.prompt);
    setCategory(q.category === 'mix' ? 'manga' : q.category);
    setDifficulty(q.difficulty);
    const padded = [...q.options, '', '', '', ''].slice(0, 4);
    setOptions(padded);
    setCorrectIndex(q.correctIndex);
    setExplanation(q.explanation ?? '');
    setError(null);
  };

  /** Deleting a question is irreversible and the button sits next to Edit. */
  const confirmRemove = (q: { id: string; prompt: string }) => {
    Alert.alert(
      'Supprimer cette question ?',
      q.prompt,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            if (editingId === q.id) resetForm();
            remove(q.id);
          },
        },
      ],
      { cancelable: true },
    );
  };

  const onSave = () => {
    const trimmed = options.map((o) => o.trim());
    const correctText = trimmed[correctIndex] ?? '';
    if (!prompt.trim()) return setError('La question est vide.');
    const cleaned = trimmed.filter(Boolean);
    if (cleaned.length < 2) return setError('Ajoutez au moins 2 réponses.');
    if (!correctText) return setError('La bonne réponse sélectionnée est vide.');
    const newCorrect = cleaned.indexOf(correctText);

    const input = {
      category,
      difficulty,
      prompt,
      options: cleaned,
      correctIndex: newCorrect,
      explanation,
    };
    if (editingId) update(editingId, input);
    else add(input);
    resetForm();
  };

  return (
    <Screen>
      <Header title="Éditeur de questions" subtitle={`${questions.length} question(s) perso`} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            {editingId ? 'MODIFIER LA QUESTION' : 'NOUVELLE QUESTION'}
          </Txt>
          <Field label="QUESTION" value={prompt} onChangeText={setPrompt} placeholder="Votre question ?" maxLength={160} />

          <Txt variant="label" tone="muted">
            CATÉGORIE
          </Txt>
          <Segmented wrap options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />

          <Txt variant="label" tone="muted">
            DIFFICULTÉ
          </Txt>
          <Segmented wrap options={DIFFICULTY_OPTIONS} value={difficulty} onChange={setDifficulty} />

          {options.map((opt, i) => (
            <Field
              key={i}
              label={`RÉPONSE ${LETTERS[i]}${i >= 2 ? ' (optionnel)' : ''}`}
              value={opt}
              onChangeText={(t) => setOption(i, t)}
              placeholder={`Réponse ${LETTERS[i]}`}
              maxLength={80}
            />
          ))}

          <Txt variant="label" tone="muted">
            BONNE RÉPONSE
          </Txt>
          <Segmented
            options={CORRECT_OPTIONS}
            value={String(correctIndex)}
            onChange={(v) => setCorrectIndex(Number(v))}
          />

          <Field
            label="EXPLICATION (optionnel)"
            value={explanation}
            onChangeText={setExplanation}
            placeholder="Affichée au moment de la révélation"
            maxLength={160}
          />

          {error ? (
            <Txt tone="danger" center>
              {error}
            </Txt>
          ) : null}

          <View style={styles.formButtons}>
            {editingId ? (
              <Button label="Annuler" variant="ghost" onPress={resetForm} />
            ) : null}
            <Button
              label={editingId ? 'Mettre à jour' : 'Ajouter'}
              icon="save"
              onPress={onSave}
              style={styles.flex}
            />
          </View>
        </Card>

        {/* Custom questions used to be stuck on the phone that wrote them:
            their author had to host to ever see them played. */}
        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            PARTAGER MES QUESTIONS
          </Txt>
          <View style={styles.formButtons}>
            <Button
              label="Exporter"
              icon="share-outline"
              variant="secondary"
              disabled={questions.length === 0}
              onPress={onExport}
              style={styles.flex}
            />
            <Button
              label={importing ? 'Annuler' : 'Importer'}
              icon="download-outline"
              variant="secondary"
              onPress={() => {
                setImporting(!importing);
                setImportText('');
                setImportResult(null);
              }}
              style={styles.flex}
            />
          </View>
          {importing ? (
            <>
              <Field
                label="COLLEZ ICI LE TEXTE EXPORTÉ"
                value={importText}
                onChangeText={setImportText}
                placeholder='[{"category":"manga", …}]'
                multiline
                numberOfLines={4}
                autoCapitalize="none"
              />
              <Button label="Ajouter ces questions" icon="checkmark" full onPress={onImport} />
            </>
          ) : null}
          {importResult ? (
            <Txt variant="caption" tone={importResult.startsWith('Erreur') ? 'danger' : 'success'}>
              {importResult}
            </Txt>
          ) : null}
        </Card>

        {/* Filed from the MC screen during a party; reviewed here, calmly. */}
        {reports.length > 0 ? (
          <Card style={styles.section}>
            <Txt variant="label" tone="warning">
              QUESTIONS SIGNALÉES ({reports.length})
            </Txt>
            {reports.slice(0, 5).map((r) => (
              <Txt key={r.questionId} variant="caption" tone="muted" numberOfLines={2}>
                • {r.prompt} → {r.answer}
              </Txt>
            ))}
            <View style={styles.formButtons}>
              <Button
                label="Exporter la liste"
                icon="share-outline"
                variant="secondary"
                size="sm"
                onPress={() =>
                  void Share.share({ message: exportReports() }).catch(() => undefined)
                }
                style={styles.flex}
              />
              <Button
                label="Vider"
                icon="trash-outline"
                variant="ghost"
                size="sm"
                onPress={clearReports}
                style={styles.flex}
              />
            </View>
          </Card>
        ) : null}

        <Txt variant="subtitle">Mes questions ({questions.length})</Txt>

        {/* Past a couple of dozen, an unfiltered list is unusable. */}
        {questions.length > 5 ? (
          <Card style={styles.section}>
            <Field
              label="RECHERCHER"
              value={search}
              onChangeText={setSearch}
              placeholder="Mot de l’énoncé ou d’une réponse"
              autoCapitalize="none"
            />
            <Segmented
              wrap
              options={FILTER_OPTIONS}
              value={filter}
              onChange={(v) => setFilter(v as QuestionCategory | 'all')}
            />
          </Card>
        ) : null}

        {visible.length === 0 ? (
          <EmptyState
            icon="create-outline"
            title={questions.length === 0 ? 'Aucune question personnalisée' : 'Aucun résultat'}
            hint={
              questions.length === 0
                ? 'Remplissez le formulaire ci-dessus : vos questions rejoignent le pool de jeu quand vous hébergez.'
                : 'Aucune de vos questions ne correspond à cette recherche.'
            }
          />
        ) : (
          visible.map((q) => (
            <Card key={q.id} alt style={styles.qRow}>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt variant="body" weight="700" numberOfLines={2}>
                  {q.prompt}
                </Txt>
                <View style={styles.qMeta}>
                  <Chip label={CATEGORY_LABELS[q.category]} />
                  <Chip label={DIFFICULTY_LABELS[q.difficulty]} active color={DIFFICULTY_CONFIG[q.difficulty].color} />
                </View>
              </View>
              <IconButton
                icon="create-outline"
                label="Modifier cette question"
                size={20}
                color={theme.colors.primary}
                onPress={() => onEdit(q.id)}
              />
              <IconButton
                icon="trash-outline"
                label="Supprimer cette question"
                size={20}
                color={theme.colors.danger}
                onPress={() => confirmRemove(q)}
              />
            </Card>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  section: { gap: SPACING.md },
  formButtons: { flexDirection: 'row', gap: SPACING.sm, alignItems: 'center' },
  flex: { flex: 1 },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  qMeta: { flexDirection: 'row', gap: SPACING.sm, flexWrap: 'wrap' },
});
