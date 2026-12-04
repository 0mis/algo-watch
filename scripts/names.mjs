// Plain-English names for the parameters people ask about most.
// Anything not listed here still shows up on the site under its raw name.
// Corrections are welcome: open a pull request.

const PREFIX = 'rust_home_mixer_';

// group "action": what one predicted action by a viewer is worth in the score.
const ACTIONS = {
  favorite_weight: ['Like', 'A viewer likes the post.'],
  reply_weight: ['Reply', 'A viewer replies to the post.'],
  bidirectional_follow_reply_weight_boost: [
    'Reply between mutuals (bonus)',
    'Added on top of the reply weight when the author and the viewer follow each other.',
  ],
  retweet_weight: ['Repost', 'A viewer reposts it.'],
  quote_weight: ['Quote', 'A viewer quotes it.'],
  share_weight: ['Share', 'A viewer uses the share button.'],
  share_via_dm_weight: ['Share by DM', 'A viewer sends the post to someone in a DM.'],
  share_via_copy_link_weight: ['Copy link', 'A viewer copies the link to the post.'],
  follow_author_weight: ['Follow', 'A viewer follows the author from the post.'],
  click_weight: ['Open the post', 'A viewer taps into the post.'],
  profile_click_weight: ['Profile visit', "A viewer opens the author's profile."],
  open_link_weight: ['Open a link', 'A viewer opens a link in the post.'],
  photo_expand_weight: ['Open a photo', 'A viewer expands an image.'],
  dwell_weight: ['Stop on the post', 'A viewer pauses on the post in the feed.'],
  cont_dwell_time_weight: ['Time on the post', 'Per predicted second spent on the post in the feed.'],
  cont_click_dwell_time_weight: ['Time after opening', 'Per predicted second spent after tapping into the post.'],
  video_open_weight: ['Open a video', 'A viewer opens a video.'],
  vqv_weight: ['Video view', 'A viewer watches a meaningful part of a video.'],
  completion_weight: ['Finished the video', 'A viewer watches a video to the end.'],
  quoted_click_weight: ['Open the quoted post', 'A viewer taps into the post being quoted.'],
  not_interested_weight: ['"Not interested"', 'A viewer taps Not interested.'],
  block_author_weight: ['Block', 'A viewer blocks the author.'],
  mute_author_weight: ['Mute', 'A viewer mutes the author.'],
  report_weight: ['Report', 'A viewer reports the post.'],
  not_dwelled_weight: ['Scrolled past', 'A viewer scrolls past without stopping.'],
};

// group "rule": limits and switches that decide who gets what treatment.
const RULES = {
  cold_start_follower_cap: [
    'New-post boost: follower limit',
    'Accounts at or under this size can get the boost for brand-new posts.',
  ],
  cold_start_max_post_age_secs: [
    'New-post boost: age limit (seconds)',
    'A post older than this no longer gets the boost.',
  ],
  cold_start_impression_threshold: [
    'New-post boost: view limit',
    'The boost ends once a post has this many Home views.',
  ],
  cold_start_slot_min: ['New-post boost: highest slot', 'The best feed position the boost can place a post in.'],
  cold_start_slot_max: ['New-post boost: lowest slot', 'The lowest feed position the boost uses.'],
  enable_phoenix_oon_replies: [
    "Recommend strangers' replies",
    'Whether replies from accounts you do not follow can be recommended.',
  ],
  vm_ranker_send_engagement_ineligible: [
    'Send "bait" labels to the ranker',
    'Posts labeled as pushing for replies, shares or clicks are flagged to the ranker.',
  ],
  engagement_labels_max_candidates: [
    '"Bait" labels: posts checked per feed',
    'How many top posts are checked for those labels on each feed build.',
  ],
  vm_ranker_exclude_ineligible_engagement_heads: [
    '"Bait" labels take effect',
    'When on, a post labeled as pushing for replies, shares or clicks loses its score for that action.',
  ],
  vm_ranker_negativity_demotion_enabled: [
    'Cut for high repost-to-like posts',
    "A cut for non-followers' posts with many reposts per like or unusually many link clicks.",
  ],
  vm_ranker_negativity_demotion_multiplier: [
    'Repost-to-like cut: multiplier',
    'The score of a post caught by that cut is multiplied by this.',
  ],
  vm_ranker_negativity_demotion_repost_like_ratio: [
    'Repost-to-like cut: ratio',
    'Reposts divided by likes above this can trigger the cut.',
  ],
  vm_ranker_negativity_demotion_min_likes: [
    'Repost-to-like cut: minimum likes',
    'The ratio is only checked on posts with at least this many likes.',
  ],
  vm_ranker_negativity_demotion_open_link_ratio: [
    'Repost-to-like cut: link-click ratio',
    'A predicted link-click score this many times the typical top post can also trigger the cut.',
  ],
  vm_ranker_content_dedup_enabled: [
    'One copy per feed (ranker switch)',
    'When on, the ranker keeps only the best-scoring copy of the same media in a feed.',
  ],
  vm_ranker_send_content_dedup_inputs: [
    'One copy per feed',
    'Show only the best-scoring copy when several accounts post the same media.',
  ],
  completion_min_video_duration_ms: [
    '"Finished the video": minimum length (ms)',
    'Only videos at least this long count for the finished-video score.',
  ],
};

export function describe(key) {
  const short = key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key;
  if (ACTIONS[short]) return { label: ACTIONS[short][0], help: ACTIONS[short][1], group: 'action' };
  if (RULES[short]) return { label: RULES[short][0], help: RULES[short][1], group: 'rule' };
  return {};
}
