import React, { useMemo, useRef, useState } from 'react';
import {
  Heart,
  Image as ImageIcon,
  Languages,
  Lightbulb,
  Loader2,
  MessageSquare,
  Pin,
  Send,
  Sparkles,
  ThumbsUp,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  CommentItem,
  FeedPost,
  PostCategory,
  PostMedia,
  ReactionType,
  UserAccount,
} from '../../types';
import { Avatar, MediaFrame } from '../ui/Common';
import { InlineTranslator } from '../ui/InlineTranslator';
import { saveMediaFile } from '../../data/mediaStorage';
import { useI18n } from '../../i18n/I18nContext';
import { getSuggestedTargetLang, translateText } from '../../services/translate';
import { formatRelativeTime, uid } from '../../utils/format';

interface FeedViewProps {
  currentUser: UserAccount;
  users: UserAccount[];
  posts: FeedPost[];
  onCreatePost: (post: Omit<FeedPost, 'id' | 'createdAt' | 'reactions' | 'comments'>) => void;
  onToggleReaction: (postId: string, reaction: ReactionType) => void;
  onAddComment: (postId: string, content: string, parentCommentId?: string) => void;
  onToggleCommentLike: (postId: string, commentId: string) => void;
  onTogglePinPost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onOpenDirectChat: (userId: string) => void;
}

const REACTION_META: Record<ReactionType, { label: string; labelAr: string; icon: React.ComponentType<{ className?: string }> }> = {
  like: { label: "J'aime", labelAr: 'أعجبني', icon: ThumbsUp },
  solidarity: { label: 'Solidaire', labelAr: 'تضامن', icon: Heart },
  useful: { label: 'Utile', labelAr: 'مفيد', icon: Lightbulb },
  bravo: { label: 'Bravo', labelAr: 'أحسنت', icon: Sparkles },
};

const CATEGORY_LABELS: Record<PostCategory, { fr: string; ar: string }> = {
  official: { fr: 'Annonce officielle', ar: 'إعلان رسمي' },
  works: { fr: 'Travaux', ar: 'الأشغال' },
  discussion: { fr: 'Discussion voisins', ar: 'نقاشات الجيران' },
};

function countAllComments(comments: CommentItem[]): number {
  return comments.reduce((acc, c) => acc + 1 + countAllComments(c.replies), 0);
}

interface CommentNodeProps {
  comment: CommentItem;
  usersById: Map<string, UserAccount>;
  currentUserId: string;
  autoTrigger?: boolean;
  depth?: number;
  onLike: (commentId: string) => void;
  onReply: (parentId: string, content: string) => void;
}

const CommentNode: React.FC<CommentNodeProps> = ({
  comment,
  usersById,
  currentUserId,
  autoTrigger = false,
  depth = 0,
  onLike,
  onReply,
}) => {
  const { lang, t } = useI18n();
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const author = usersById.get(comment.authorId);
  const liked = comment.likes.includes(currentUserId);

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    onReply(comment.id, replyText.trim());
    setReplyText('');
    setReplying(false);
  };

  return (
    <div className={depth > 0 ? 'ms-8 mt-2.5 sm:ms-10' : 'mt-3'}>
      <div className="flex items-start gap-2.5">
        <Avatar user={author} size={depth > 0 ? 'xs' : 'sm'} />
        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-[#F3F2EF] px-3.5 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[13px] font-semibold text-[#2C2420]">
                {author?.fullName ?? 'Résident'}
              </span>
              {author && (
                <span className="text-[11px] text-[#847871]">{author.apartment}</span>
              )}
            </div>
            <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-[#2C2420]">
              {comment.content}
            </p>
            <InlineTranslator text={comment.content} autoTrigger={autoTrigger} compact />
          </div>
          <div className="mt-1 flex items-center gap-4 px-2 text-[11px] text-[#5C514B]">
            <span>{formatRelativeTime(comment.createdAt)}</span>
            <button
              type="button"
              onClick={() => onLike(comment.id)}
              className={`font-medium transition-colors hover:text-[#A63D32] ${
                liked ? 'text-[#A63D32]' : ''
              }`}
            >
              {lang === 'ar' ? 'أعجبني' : 'J’aime'}
              {comment.likes.length > 0 ? ` (${comment.likes.length})` : ''}
            </button>
            {depth < 2 && (
              <button
                type="button"
                onClick={() => setReplying((p) => !p)}
                className="font-medium transition-colors hover:text-[#A63D32]"
              >
                {t.reply}
              </button>
            )}
          </div>

          {replying && (
            <form onSubmit={handleReplySubmit} className="mt-2 flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? `رد على ${author?.fullName.split(' ')[0] ?? 'هذا التعليق'}…`
                    : `Répondre à ${author?.fullName.split(' ')[0] ?? 'ce commentaire'}…`
                }
                className="h-9 flex-1 rounded-full border border-[#DCD7CE] bg-white px-3.5 text-xs text-[#2C2420] focus:border-[#A63D32] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#A63D32] text-white hover:bg-[#8C3127]"
                aria-label={lang === 'ar' ? 'إرسال الرد' : 'Envoyer la réponse'}
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>

      {comment.replies.length > 0 && (
        <div>
          {comment.replies.map((reply) => (
            <CommentNode
              key={reply.id}
              comment={reply}
              usersById={usersById}
              currentUserId={currentUserId}
              autoTrigger={autoTrigger}
              depth={depth + 1}
              onLike={onLike}
              onReply={onReply}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FeedView: React.FC<FeedViewProps> = ({
  currentUser,
  users,
  posts,
  onCreatePost,
  onToggleReaction,
  onAddComment,
  onToggleCommentLike,
  onTogglePinPost,
  onDeletePost,
  onOpenDirectChat,
}) => {
  const { t, lang, autoTranslate, setAutoTranslate } = useI18n();
  const [filter, setFilter] = useState<'all' | PostCategory>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [translatingPostDraft, setTranslatingPostDraft] = useState(false);
  const [postCategory, setPostCategory] = useState<PostCategory>(
    currentUser.role === 'admin' ? 'official' : 'discussion'
  );
  const [pinPost, setPinPost] = useState(false);
  const [mediaList, setMediaList] = useState<PostMedia[]>([]);
  const [mediaError, setMediaError] = useState('');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const firstName = currentUser.fullName.split(' ')[0];

  const filteredPosts = useMemo(() => {
    const base = filter === 'all' ? posts : posts.filter((p) => p.category === filter);
    return [...base].sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt
    );
  }, [posts, filter]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setMediaError('');
    setComposerOpen(true);

    for (const file of files) {
      if (type === 'image' && file.size > 15 * 1024 * 1024) {
        setMediaError('Image trop volumineuse (max 15 Mo).');
        continue;
      }
      if (type === 'video' && file.size > 60 * 1024 * 1024) {
        setMediaError('Vidéo trop volumineuse (max 60 Mo).');
        continue;
      }
      try {
        const saved = await saveMediaFile(file, {
          kind: type,
          source: 'feed',
          fileName: file.name,
        });
        setMediaList((prev) => [
          ...prev,
          { id: uid('media'), type, url: saved.url, caption: file.name },
        ]);
      } catch {
        setMediaError('Impossible d’enregistrer le média dans le stockage local (10 jours).');
      }
    }
    e.target.value = '';
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() && mediaList.length === 0) return;

    onCreatePost({
      authorId: currentUser.id,
      category: currentUser.role === 'admin' ? postCategory : postCategory === 'official' ? 'discussion' : postCategory,
      title: postTitle.trim() || undefined,
      content: postContent.trim(),
      media: mediaList,
      pinned: currentUser.role === 'admin' && pinPost,
    });

    setPostTitle('');
    setPostContent('');
    setMediaList([]);
    setPinPost(false);
    setComposerOpen(false);
    setMediaError('');
  };

  const submitComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const val = (commentInputs[postId] ?? '').trim();
    if (!val) return;
    onAddComment(postId, val);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  };

  const filterTabs: Array<{ id: 'all' | PostCategory; label: string }> = [
    { id: 'all', label: t.allPosts },
    { id: 'official', label: t.officialPosts },
    { id: 'works', label: t.worksPosts },
    { id: 'discussion', label: t.neighborPosts },
  ];

  return (
    <div className="space-y-4">
      {/* Quick Post Composer ("Quoi de neuf, [Nom] ?") */}
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar user={currentUser} size="md" showPresence />
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="flex h-11 flex-1 items-center rounded-full bg-[#F3F2EF] px-4 text-start text-sm text-[#5C514B] transition-colors hover:bg-[#EAE7E0]"
          >
            {t.whatsNew}, {firstName} ?
          </button>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFileChange(e, 'image')}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => handleFileChange(e, 'video')}
        />

        {composerOpen ? (
          <form onSubmit={handlePublish} className="mt-4 space-y-3 border-t border-[#EFECE6] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['discussion', 'works', ...(currentUser.role === 'admin' ? ['official'] : [])] as PostCategory[]).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPostCategory(cat)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        postCategory === cat
                          ? 'bg-[#2C2420] text-[#FBF7F2]'
                          : 'bg-[#F3F2EF] text-[#5C514B] hover:text-[#2C2420]'
                      }`}
                    >
                      {CATEGORY_LABELS[cat][lang]}
                    </button>
                  )
                )}
              </div>

              {currentUser.role === 'admin' && (
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#5C514B]">
                  <input
                    type="checkbox"
                    checked={pinPost}
                    onChange={(e) => setPinPost(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DCD7CE] accent-[#A63D32]"
                  />
                  Épingler en haut
                </label>
              )}
            </div>

            <input
              type="text"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Titre (facultatif)"
              className="h-10 w-full rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] px-3.5 text-sm font-medium text-[#2C2420] placeholder:text-[#9A8F88] focus:border-[#A63D32] focus:bg-white focus:outline-none"
            />
            <textarea
              rows={3}
              autoFocus
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="Partagez une information, un coup de main, une question à vos voisins…"
              className="w-full resize-none rounded-lg border border-[#DCD7CE] bg-[#FDFCFA] p-3.5 text-sm leading-relaxed text-[#2C2420] placeholder:text-[#9A8F88] focus:border-[#A63D32] focus:bg-white focus:outline-none"
            />

            {mediaList.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {mediaList.map((m) => (
                  <div key={m.id} className="relative overflow-hidden rounded-xl border border-[#E5E2DC]">
                    <MediaFrame src={m.url} alt={m.caption ?? 'Média'} type={m.type} className="h-36 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setMediaList((prev) => prev.filter((item) => item.id !== m.id))}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
                      aria-label="Retirer ce média"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {mediaError && <p className="text-xs text-[#A63D32]">{mediaError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
                >
                  <ImageIcon className="h-4 w-4 text-[#1F6E4A]" />
                  Photo
                </button>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]"
                >
                  <Video className="h-4 w-4 text-[#A63D32]" />
                  {t.video}
                </button>
                {postContent.trim().length > 0 && (
                  <button
                    type="button"
                    disabled={translatingPostDraft}
                    onClick={async () => {
                      setTranslatingPostDraft(true);
                      setMediaError('');
                      try {
                        const target = getSuggestedTargetLang(postContent);
                        const [contentRes, titleRes] = await Promise.all([
                          translateText(postContent, target, { immediate: true }),
                          postTitle.trim()
                            ? translateText(postTitle, target, { immediate: true })
                            : Promise.resolve(null),
                        ]);
                        setPostContent(contentRes.translatedText);
                        if (titleRes) setPostTitle(titleRes.translatedText);
                      } catch (err) {
                        setMediaError(
                          err instanceof Error ? err.message : 'Erreur de traduction.'
                        );
                      } finally {
                        setTranslatingPostDraft(false);
                      }
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FBF7F2] px-3 text-xs font-medium text-[#A63D32] hover:bg-[#F7EBE9] disabled:opacity-50"
                  >
                    {translatingPostDraft ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Languages className="h-3.5 w-3.5" />
                    )}
                    {lang === 'ar' ? 'ترجمة المسودة' : 'Traduire FR ⇄ AR'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    setMediaError('');
                  }}
                  className="h-9 rounded-lg px-3.5 text-xs font-medium text-[#5C514B] hover:bg-[#F3F2EF]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={!postContent.trim() && mediaList.length === 0}
                  className="h-9 rounded-lg bg-[#A63D32] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#8C3127] disabled:opacity-45"
                >
                  Publier
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-3 flex items-center justify-around border-t border-[#EFECE6] pt-2.5">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-[#5C514B] transition-colors hover:bg-[#F3F2EF] hover:text-[#2C2420]"
            >
              <ImageIcon className="h-4 w-4 text-[#1F6E4A]" />
              Photo
            </button>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium text-[#5C514B] transition-colors hover:bg-[#F3F2EF] hover:text-[#2C2420]"
            >
              <Video className="h-4 w-4 text-[#A63D32]" />
              Vidéo
            </button>
          </div>
        )}
      </section>

      {/* Filter Bar + Auto-translate Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="slim-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#2C2420] text-[#FBF7F2]'
                    : 'border border-[#E5E2DC] bg-white text-[#5C514B] hover:bg-[#FBF7F2] hover:text-[#2C2420]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setAutoTranslate(!autoTranslate)}
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
            autoTranslate
              ? 'border-[#A63D32] bg-[#F7EBE9] text-[#A63D32]'
              : 'border-[#E5E2DC] bg-white text-[#5C514B] hover:bg-[#FBF7F2]'
          }`}
          title={autoTranslate ? t.autoTranslateOn : t.autoTranslateOff}
        >
          <Languages className="h-3.5 w-3.5" />
          <span>{t.autoTranslate}</span>
        </button>
      </div>

      {/* Feed Cards */}
      {filteredPosts.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center">
          <p className="font-display text-base font-semibold text-[#2C2420]">
            Aucune publication dans cette catégorie
          </p>
          <p className="mt-1 text-sm text-[#5C514B]">
            Soyez le premier voisin à partager une nouvelle.
          </p>
        </div>
      ) : (
        filteredPosts.map((post) => {
          const author = usersById.get(post.authorId);
          const totalComments = countAllComments(post.comments);
          const totalReactions = (Object.keys(post.reactions) as ReactionType[]).reduce(
            (sum, key) => sum + post.reactions[key].length,
            0
          );
          const myReaction = (Object.keys(post.reactions) as ReactionType[]).find((key) =>
            post.reactions[key].includes(currentUser.id)
          );
          const isExpanded = Boolean(expandedComments[post.id]) || post.comments.length <= 2;

          return (
            <article
              key={post.id}
              className={`overflow-hidden rounded-2xl border ${
                post.pinned
                  ? 'border-[#DFCFC0] bg-[#FBF7F2]'
                  : 'border-[#E5E2DC] bg-white'
              }`}
            >
              {/* Post Header */}
              <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (author && author.id !== currentUser.id) {
                        onOpenDirectChat(author.id);
                      }
                    }}
                    className="shrink-0"
                    title={author && author.id !== currentUser.id ? `Envoyer un message à ${author.fullName}` : undefined}
                  >
                    <Avatar user={author} size="md" showPresence={author?.id !== currentUser.id} />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-display text-[15px] font-semibold text-[#2C2420]">
                        {author?.fullName ?? 'Résident'}
                      </span>
                      <span className="text-xs text-[#847871]">
                        {author?.apartment ?? ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#847871]">
                      <span>{CATEGORY_LABELS[post.category][lang]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(post.createdAt)}</span>
                      {post.pinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-[#A63D32]">
                            <Pin className="h-3 w-3" />
                            {lang === 'ar' ? 'مثبّت' : 'Épinglée'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {(currentUser.role === 'admin' || post.authorId === currentUser.id) && (
                  <div className="flex shrink-0 items-center gap-1">
                    {currentUser.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => onTogglePinPost(post.id)}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                          post.pinned
                            ? 'bg-[#F7EBE9] text-[#A63D32]'
                            : 'text-[#847871] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                        }`}
                        title={post.pinned ? 'Désépingler' : 'Épingler'}
                        aria-label={post.pinned ? 'Désépingler' : 'Épingler'}
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeletePost(post.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#847871] transition-colors hover:bg-[#F7EBE9] hover:text-[#A63D32]"
                      title="Supprimer la publication"
                      aria-label="Supprimer la publication"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="px-4 pb-3 sm:px-5">
                {post.title && (
                  <h3 className="mb-1.5 font-display text-lg font-semibold leading-snug text-[#2C2420]">
                    {post.title}
                  </h3>
                )}
                {post.content && (
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[#2C2420]">
                    {post.content}
                  </p>
                )}
                {(post.title || post.content) && (
                  <InlineTranslator
                    text={[post.title, post.content].filter(Boolean).join('\n\n')}
                    autoTrigger={autoTranslate}
                  />
                )}
              </div>

              {/* Media */}
              {post.media.length > 0 && (
                <div className={post.media.length > 1 ? 'grid grid-cols-2 gap-1 bg-[#F3F2EF]' : 'bg-[#F3F2EF]'}>
                  {post.media.map((m) => (
                    <figure key={m.id} className="overflow-hidden">
                      <MediaFrame
                        src={m.url}
                        alt={m.caption ?? post.title ?? 'Photo de publication'}
                        type={m.type}
                        className={
                          post.media.length > 1
                            ? 'h-60 w-full object-cover'
                            : 'max-h-[440px] w-full object-cover'
                        }
                      />
                    </figure>
                  ))}
                </div>
              )}

              {/* Stats line */}
              <div className="flex items-center justify-between border-b border-[#EFECE6] px-4 py-2.5 text-xs text-[#5C514B] sm:px-5 tabular-nums">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {totalReactions === 0 ? (
                    <span className="text-[#847871]">
                      {lang === 'ar' ? 'كن أول من يتفاعل' : 'Soyez le premier à réagir'}
                    </span>
                  ) : (
                    (Object.keys(post.reactions) as ReactionType[])
                      .filter((r) => post.reactions[r].length > 0)
                      .map((r) => {
                        const RIcon = REACTION_META[r].icon;
                        return (
                          <span key={r} className="inline-flex items-center gap-1 text-[#5C514B]">
                            <RIcon className="h-3.5 w-3.5 text-[#A63D32]" />
                            <span>{lang === 'ar' ? REACTION_META[r].labelAr : REACTION_META[r].label}</span>
                            <span className="text-[#847871]">{post.reactions[r].length}</span>
                          </span>
                        );
                      })
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedComments((prev) => ({ ...prev, [post.id]: !isExpanded }))
                  }
                  className="shrink-0 hover:underline"
                >
                  {lang === 'ar'
                    ? `${totalComments} تعليق`
                    : `${totalComments} commentaire${totalComments > 1 ? 's' : ''}`}
                </button>
              </div>

              {/* Action Bar */}
              <div className="relative grid grid-cols-2 border-b border-[#EFECE6] px-2 py-1 sm:px-4">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setReactionPickerFor((prev) => (prev === post.id ? null : post.id))
                    }
                    className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors hover:bg-black/5 ${
                      myReaction ? 'text-[#A63D32]' : 'text-[#5C514B]'
                    }`}
                  >
                    {myReaction ? (
                      <>
                        {React.createElement(REACTION_META[myReaction].icon, {
                          className: 'h-4 w-4',
                        })}
                        <span>
                          {lang === 'ar'
                            ? REACTION_META[myReaction].labelAr
                            : REACTION_META[myReaction].label}
                        </span>
                      </>
                    ) : (
                      <>
                        <ThumbsUp className="h-4 w-4" />
                        <span>{t.react}</span>
                      </>
                    )}
                  </button>

                  {reactionPickerFor === post.id && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setReactionPickerFor(null)}
                      />
                      <div className="absolute bottom-11 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white p-1.5 shadow-lg">
                        {(Object.keys(REACTION_META) as ReactionType[]).map((rKey) => {
                          const RIcon = REACTION_META[rKey].icon;
                          const active = post.reactions[rKey].includes(currentUser.id);
                          return (
                            <button
                              key={rKey}
                              type="button"
                              onClick={() => {
                                onToggleReaction(post.id, rKey);
                                setReactionPickerFor(null);
                              }}
                              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                active
                                  ? 'bg-[#F7EBE9] text-[#A63D32]'
                                  : 'text-[#5C514B] hover:bg-[#F3F2EF] hover:text-[#2C2420]'
                              }`}
                            >
                              <RIcon className="h-3.5 w-3.5" />
                              {lang === 'ar' ? REACTION_META[rKey].labelAr : REACTION_META[rKey].label}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setExpandedComments((prev) => ({ ...prev, [post.id]: true }));
                    const el = document.getElementById(`comment-input-${post.id}`);
                    el?.focus();
                  }}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium text-[#5C514B] transition-colors hover:bg-black/5"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Commenter</span>
                </button>
              </div>

              {/* Comments Section */}
              <div className="bg-white/70 px-4 pb-4 pt-1 sm:px-5">
                {post.comments.length > 0 && isExpanded && (
                  <div className="mb-3">
                    {post.comments.map((comment) => (
                      <CommentNode
                        key={comment.id}
                        comment={comment}
                        usersById={usersById}
                        currentUserId={currentUser.id}
                        autoTrigger={autoTranslate}
                        onLike={(cId) => onToggleCommentLike(post.id, cId)}
                        onReply={(parentId, txt) => onAddComment(post.id, txt, parentId)}
                      />
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => submitComment(post.id, e)}
                  className="mt-2.5 flex items-center gap-2.5"
                >
                  <Avatar user={currentUser} size="sm" />
                  <input
                    id={`comment-input-${post.id}`}
                    type="text"
                    value={commentInputs[post.id] ?? ''}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                    }
                    placeholder="Écrire un commentaire…"
                    className="h-10 flex-1 rounded-full bg-[#F3F2EF] px-4 text-sm text-[#2C2420] placeholder:text-[#847871] focus:outline-none focus:ring-2 focus:ring-[#A63D32]/20"
                  />
                  <button
                    type="submit"
                    disabled={!(commentInputs[post.id] ?? '').trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#A63D32] text-white transition-colors hover:bg-[#8C3127] disabled:opacity-40"
                    aria-label="Publier le commentaire"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
};
