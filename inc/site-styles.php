<?php
/**
 * THE SITE'S STYLES (2026-09-18).
 *
 * Until today a style lived in one browser. The panel could save a look as a
 * tile, update it, copy it as text and paste it back, and none of it reached
 * anyone else: the record sat in localStorage, and the theme's PHP knew
 * nothing about tiles. Manuel: "to make it really useful, someone using the
 * theme should be able to style a new tile and make this the default,
 * visible for everyone seeing that site."
 *
 * So a style has a place on the server now. This file is that place, and
 * nothing more: it does not draw, it does not decide what a style is. The
 * record it stores is the very JSON the panel's Kopieren puts on the
 * clipboard, and presets.js reads it back exactly as it reads a pasted one.
 *
 * WHAT IS STORED: one option, `architrave_panel_site_styles`, a JSON string:
 *
 *     { "styles": [ { "id": "site-…", "label": "…", …the record… } ],
 *       "default": "site-…" }
 *
 * An option since 0.6.0, so the styles belong to the SITE and survive a
 * theme change; the old theme mod `architrave_site_styles` is read as a
 * fall-back and never deleted. It shows in the Customizer as one field a
 * person can read, clear or paste into. The list may hold several looks
 * (Manuel, 2026-09-18: "a list, one is default"); the default is what a
 * first visit opens in, in place of Standard. A reader who has chosen a
 * style keeps it: their choice is in their browser, and the site's default
 * only speaks where nothing has been said.
 *
 * WHO MAY WRITE: whoever may edit theme options, so administrators
 * (Manuel, 2026-09-18). The panel shows its publish buttons to them alone;
 * the route checks the same capability and a REST nonce, whoever calls it.
 *
 * HOW IT REACHES THE PAGE: printed inline before presets.js, as the words
 * are, so the site's styles are styles on first paint and the default
 * never flashes in late. The same route answers GET without a login, so
 * anything that wants to read the site's looks, another site, an
 * assistant, can.
 *
 * @package Vibetiles
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function architrave_site_styles_raw() {
	$raw = get_option( 'architrave_panel_site_styles', null );
	if ( null === $raw || false === $raw ) {
		$raw = get_theme_mod( 'architrave_site_styles', '' );
	}
	return is_string( $raw ) ? $raw : '';
}

function architrave_site_styles() {
	return architrave_site_styles_decode( architrave_site_styles_raw() );
}

function architrave_site_styles_stamp() {
	return (int) get_option( 'architrave_panel_site_styles_stamp', 0 );
}

function architrave_site_styles_decode( $raw ) {
	$decoded        = json_decode( $raw, true );
	$state          = architrave_site_styles_clean( is_array( $decoded ) ? $decoded : array() );
	$state['stamp'] = isset( $decoded['stamp'] ) ? (int) $decoded['stamp'] : architrave_site_styles_stamp();
	return $state;
}

function architrave_site_styles_with_revisions( $state ) {
	$state['revisions'] = array();
	foreach ( $state['styles'] as $record ) {
		$state['revisions'][ $record['id'] ] = architrave_site_style_revision( $record );
	}
	return $state;
}

function architrave_site_style_revision( $record ) {
	return hash( 'sha256', wp_json_encode( $record ) );
}

function architrave_site_styles_clean( $state ) {
	$styles = array();
	$seen   = array();
	if ( isset( $state['styles'] ) && is_array( $state['styles'] ) ) {
		foreach ( $state['styles'] as $record ) {
			$clean = architrave_site_style_record( $record );
			if ( null === $clean || isset( $seen[ $clean['id'] ] ) ) {
				continue;
			}
			$seen[ $clean['id'] ] = true;
			$styles[]             = $clean;
			if ( count( $styles ) >= 24 ) {
				break;
			}
		}
	}
	$default = isset( $state['default'] ) && is_string( $state['default'] ) ? $state['default'] : '';

	$built_in = (bool) preg_match( '/^[a-z][a-z0-9-]{0,30}$/', $default ) && 0 !== strpos( $default, 'site-' );
	$guest    = function_exists( 'architrave_panel_is_guest' ) && architrave_panel_is_guest();
	if ( 'host' === $default || ( 'standard' === $default && ! $guest ) || ( '' !== $default && ! isset( $seen[ $default ] ) && ! $built_in ) ) {
		$default = '';
	}

	$readers = null;
	if ( isset( $state['readers'] ) && is_array( $state['readers'] ) ) {
		$readers = array();
		foreach ( $state['readers'] as $reader_id ) {

			if ( is_string( $reader_id ) && 0 === strpos( $reader_id, 'site-' ) && ! isset( $seen[ $reader_id ] ) ) {
				continue;
			}
			if ( is_string( $reader_id ) && preg_match( '/^[a-z0-9-]{1,48}$/', $reader_id ) && ! in_array( $reader_id, $readers, true ) ) {
				$readers[] = $reader_id;
			}

			if ( count( $readers ) >= 64 ) {
				break;
			}
		}
	}

	$starters = array();
	if ( isset( $state['starters'] ) && is_array( $state['starters'] ) ) {
		foreach ( $state['starters'] as $slug => $starter_id ) {
			if ( is_string( $slug ) && preg_match( '/^[a-z][a-z0-9-]{0,30}$/', $slug ) && is_string( $starter_id ) && isset( $seen[ $starter_id ] ) ) {
				$starters[ $slug ] = $starter_id;
			}
		}
	}
	return array(
		'styles'  => $styles,
		'default' => $default,
		'readers' => $readers,
		'starters' => $starters,

		'readersCopy' => isset( $state['readersCopy'] ) && rest_sanitize_boolean( $state['readersCopy'] ),

		'button'      => architrave_site_styles_button( isset( $state['button'] ) ? $state['button'] : null ),
	);
}

function architrave_site_styles_button( $raw ) {
	$raw   = is_array( $raw ) ? $raw : array();
	$lists = array(
		'place' => array( 'auto', 'bottom-center', 'bottom-left', 'bottom-right', 'top-left', 'top-right', 'left', 'right' ),
		'fixed' => array( 'bottom-center', 'bottom-left', 'bottom-right', 'top-left', 'top-right', 'left', 'right' ),
		'size'  => array( 'medium', 'small', 'large' ),
		'color' => array( 'panel', 'site', 'own' ),
		'who'   => array( 'everyone', 'me' ),

		'show'    => array( 'hover', 'icon', 'both' ),
		'corners' => array( 'site', 'round' ),

		'band'    => array( 'dusk', 'ocean', 'meadow', 'candy', 'ember', 'mono' ),

		'glyph'   => array( 'sliders', 'aa', 'sparkles', 'brush' ),
	);
	if ( ! isset( $raw['show'] ) && isset( $raw['size'] ) ) {
		$raw['show'] = 'small' === $raw['size'] ? 'icon' : ( 'large' === $raw['size'] ? 'both' : 'hover' );
	}
	if ( isset( $raw['color'] ) && 'accent' === $raw['color'] ) {
		$raw['color'] = 'site';
	}
	$out = array();
	foreach ( $lists as $key => $allowed ) {
		$out[ $key ] = isset( $raw[ $key ] ) && in_array( $raw[ $key ], $allowed, true ) ? $raw[ $key ] : $allowed[0];
	}
	$out['aurora']  = isset( $raw['aurora'] ) ? (bool) $raw['aurora'] : true;

	$own         = isset( $raw['own'] ) && is_string( $raw['own'] ) ? sanitize_hex_color( $raw['own'] ) : '';
	$out['own']  = $own ? strtolower( $own ) : '#0a84ff';
	$out['icon']  = isset( $raw['icon'] ) ? (bool) $raw['icon'] : true;
	$out['label'] = isset( $raw['label'] ) && is_string( $raw['label'] ) ? mb_substr( trim( sanitize_text_field( $raw['label'] ) ), 0, 30 ) : '';
	return $out;
}

function architrave_site_style_record( $record, $fresh = false ) {
	if ( ! is_array( $record ) ) {
		return null;
	}

	$record = array(
		'id'    => isset( $record['id'] ) ? $record['id'] : '',
		'label' => isset( $record['label'] ) ? $record['label'] : '',
	) + $record;

	if ( isset( $record['colours'] ) && is_array( $record['colours'] ) ) {
		foreach ( $record['colours'] as $side => $colours ) {
			if ( is_array( $colours ) && isset( $colours['muted-foreground'] ) && ! isset( $colours['mutedText'] ) ) {
				$record['colours'][ $side ]['mutedText'] = $colours['muted-foreground'];
			}
		}
	}
	$clean = architrave_site_style_values( $record, 0 );
	if ( ! is_array( $clean ) ) {
		return null;
	}

	if ( isset( $clean['colours'] ) ) {
		$colours = array();
		foreach ( array( 'light', 'dark' ) as $side ) {
			if ( empty( $clean['colours'][ $side ] ) || ! is_array( $clean['colours'][ $side ] ) ) {
				continue;
			}
			foreach ( $clean['colours'][ $side ] as $key => $value ) {
				if ( '' === $value ) {
					$colours[ $side ][ $key ] = '';
				} elseif ( is_string( $value ) && preg_match( '/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $value ) ) {
					$hex                      = 4 === strlen( $value ) ? '#' . $value[1] . $value[1] . $value[2] . $value[2] . $value[3] . $value[3] : $value;
					$colours[ $side ][ $key ] = strtolower( $hex );
				}
			}
		}
		if ( $colours ) {
			$clean['colours'] = $colours;
		} else {
			unset( $clean['colours'] );
		}
	}
	$id = isset( $clean['id'] ) && is_string( $clean['id'] ) ? $clean['id'] : '';
	if ( ! preg_match( '/^site-[a-z0-9]{1,24}$/', $id ) ) {
		return null;
	}
	$label = isset( $clean['label'] ) && is_string( $clean['label'] ) ? trim( $clean['label'] ) : '';
	if ( '' === $label ) {
		return null;
	}
	$clean['id']         = $id;
	$clean['label']      = $label;
	$known               = isset( $clean['architrave'] ) && in_array( (int) $clean['architrave'], array( 1, 2, 3, 4, 5 ), true );
	$clean['architrave'] = $known ? (int) $clean['architrave'] : ( $fresh ? 5 : 1 );
	unset( $clean['own'], $clean['site'] );
	return $clean;
}

function architrave_site_style_values( $value, $depth ) {
	if ( is_bool( $value ) ) {
		return $value;
	}
	if ( is_int( $value ) || is_float( $value ) ) {
		return $value;
	}
	if ( is_string( $value ) ) {
		$value = sanitize_text_field( $value );
		return mb_substr( $value, 0, 64 );
	}

	if ( is_array( $value ) && $depth < 5 ) {
		$out = array();
		foreach ( $value as $key => $item ) {
			if ( ! is_string( $key ) || ! preg_match( '/^[A-Za-z][A-Za-z0-9]{0,31}$/', $key ) ) {
				continue;
			}
			$clean = architrave_site_style_values( $item, $depth + 1 );
			if ( null !== $clean ) {
				$out[ $key ] = $clean;
			}

			if ( count( $out ) >= 256 ) {
				break;
			}
		}
		return $out;
	}
	return null;
}

function architrave_site_styles_write( $state ) {
	$stamp          = max( $state['stamp'] + 1, (int) floor( microtime( true ) * 1000 ) );
	$state          = architrave_site_styles_clean( $state );
	$state['stamp'] = $stamp;
	if ( ! architrave_site_styles_store_option( 'architrave_panel_site_styles', wp_json_encode( $state ), 'yes' ) ) {
		return architrave_site_styles_write_error();
	}
	return $state;
}

function architrave_site_styles_write_error() {
	return new WP_Error( 'architrave_write_failed', __( 'The site could not save the styles. Please try again.', 'vibetiles' ), array( 'status' => 500 ) );
}

function architrave_site_styles_read_option( $name ) {
	global $wpdb;
	$value = $wpdb->get_var( $wpdb->prepare( 'SELECT option_value FROM %i WHERE option_name = %s ORDER BY option_id DESC LIMIT 1', $wpdb->options, $name ) );
	return $wpdb->last_error ? architrave_site_styles_write_error() : (string) $value;
}

function architrave_site_styles_store_option( $name, $value, $autoload ) {
	global $wpdb;
	if ( ! is_string( $value ) ) {
		return false;
	}
	$there = architrave_site_styles_lock_option( $name );
	if ( null === $there ) {
		return false;
	}
	if ( $there ) {
		return false !== $wpdb->query( $wpdb->prepare( 'UPDATE %i SET option_value = %s WHERE option_name = %s', $wpdb->options, $value, $name ) );
	}
	return false !== $wpdb->query( $wpdb->prepare(
		'INSERT INTO %i (option_name, option_value, autoload) VALUES (%s, %s, %s)
		ON DUPLICATE KEY UPDATE option_value = VALUES(option_value)',
		$wpdb->options,
		$name,
		$value,
		$autoload
	) );
}

function architrave_site_styles_lock_option( $name ) {
	global $wpdb;

	$lock = defined( 'DB_ENGINE' ) && 'sqlite' === DB_ENGINE ? '' : ' FOR UPDATE';
	$ids  = $wpdb->get_col( $wpdb->prepare( 'SELECT option_id FROM %i WHERE option_name = %s', $wpdb->options, $name ) . $lock ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared -- a fixed word after a prepared query.
	return $wpdb->last_error ? null : (bool) $ids;
}

function architrave_site_styles_transaction( $mutate ) {
	global $wpdb;
	$legacy     = (string) get_theme_mod( 'architrave_site_styles', '' );
	$suppressed = $wpdb->suppress_errors( true );
	$open       = false;
	try {
		if ( false === $wpdb->query( 'START TRANSACTION' ) ) {
			return architrave_site_styles_write_error();
		}
		$open = true;
		$there = architrave_site_styles_lock_option( 'architrave_panel_site_styles' );
		if ( null === $there || ( ! $there && false === $wpdb->query( $wpdb->prepare(
			'INSERT INTO %i (option_name, option_value, autoload) VALUES (%s, %s, %s)
			ON DUPLICATE KEY UPDATE option_name = VALUES(option_name)',
			$wpdb->options,
			'architrave_panel_site_styles',
			$legacy,
			'yes'
		) ) ) ) {
			return architrave_site_styles_write_error();
		}
		$raw = architrave_site_styles_read_option( 'architrave_panel_site_styles' );
		if ( is_wp_error( $raw ) ) {
			return $raw;
		}
		$result = $mutate( $raw );
		if ( is_wp_error( $result ) ) {
			return $result;
		}
		if ( false === $wpdb->query( 'COMMIT' ) ) {
			return architrave_site_styles_write_error();
		}
		$open = false;
		wp_cache_delete( 'alloptions', 'options' );
		wp_cache_delete( 'notoptions', 'options' );
		foreach ( array( 'architrave_panel_site_styles', 'architrave_panel_style_versions', 'architrave_panel_starters_seeded' ) as $name ) {
			wp_cache_delete( $name, 'options' );
		}
		return $result;
	} finally {
		if ( $open ) {
			$wpdb->query( 'ROLLBACK' );
		}
		$wpdb->suppress_errors( $suppressed );
	}
}

const ARCHITRAVE_STYLE_VERSIONS_KEEP = 20;

function architrave_style_versions() {
	return architrave_style_versions_decode( (string) get_option( 'architrave_panel_style_versions', '' ) );
}

function architrave_style_versions_decode( $raw ) {
	$raw = json_decode( $raw, true );
	$out = array(
		'styles' => array(),
		'at'     => array(),
		'kept'   => array(),
		'start'  => array(),
	);
	if ( ! is_array( $raw ) ) {
		return $out;
	}
	foreach ( ( is_array( $raw['start'] ?? null ) ? $raw['start'] : array() ) as $id => $rec ) {
		$record = is_string( $id ) && preg_match( '/^site-[a-z0-9]{1,24}$/', $id ) && is_array( $rec ) ? architrave_site_style_record( $rec ) : null;
		if ( null !== $record ) {
			$out['start'][ $id ] = $record;
		}
	}
	foreach ( ( is_array( $raw['styles'] ?? null ) ? $raw['styles'] : array() ) as $id => $list ) {
		if ( ! is_string( $id ) || ! preg_match( '/^site-[a-z0-9]{1,24}$/', $id ) || ! is_array( $list ) ) {
			continue;
		}
		foreach ( $list as $v ) {
			$record = is_array( $v ) && is_array( $v['record'] ?? null ) ? architrave_site_style_record( $v['record'] ) : null;
			if ( null !== $record ) {
				$out['styles'][ $id ][] = array(
					't'      => (int) ( $v['t'] ?? 0 ),
					'record' => $record,
				);
			}
		}
	}
	foreach ( ( is_array( $raw['at'] ?? null ) ? $raw['at'] : array() ) as $id => $t ) {
		if ( is_string( $id ) && preg_match( '/^site-[a-z0-9]{1,24}$/', $id ) ) {
			$out['at'][ $id ] = (int) $t;
		}
	}
	foreach ( ( is_array( $raw['kept'] ?? null ) ? $raw['kept'] : array() ) as $id => $t ) {
		if ( is_string( $id ) && preg_match( '/^site-[a-z0-9]{1,24}$/', $id ) ) {
			$out['kept'][ $id ] = (int) $t;
		}
	}
	return $out;
}

function architrave_style_versions_note( &$v, $id, $replaced, $gone = false, $start = null ) {
	if ( $gone ) {
		unset( $v['styles'][ $id ], $v['at'][ $id ], $v['kept'][ $id ], $v['start'][ $id ] );
	} else {

		if ( ! isset( $v['start'][ $id ] ) ) {
			$first = is_array( $start ) ? $start : ( is_array( $replaced ) ? $replaced : null );
			if ( null !== $first ) {
				$v['start'][ $id ] = $first;
			}
		}

		$kept = (int) ( $v['kept'][ $id ] ?? 0 );
		if ( is_array( $replaced ) && time() - $kept >= 600 ) {
			$v['kept'][ $id ] = time();
			$list = $v['styles'][ $id ] ?? array();
			array_unshift(
				$list,
				array(
					't'      => (int) ( $v['at'][ $id ] ?? 0 ),
					'record' => $replaced,
				)
			);
			$v['styles'][ $id ] = array_slice( $list, 0, ARCHITRAVE_STYLE_VERSIONS_KEEP );
		}
		$v['at'][ $id ] = time();
	}
}

function architrave_style_versions_route() {
	register_rest_route(
		'architrave/v1',
		'/site-styles/versions',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'permission_callback' => 'architrave_site_styles_may_publish',
			'callback'            => static function () {
				return rest_ensure_response( architrave_style_versions() );
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_style_versions_route' );

function architrave_site_styles_sanitize( $raw ) {
	if ( ! is_string( $raw ) || '' === trim( $raw ) ) {
		return '';
	}
	$state = json_decode( $raw, true );
	if ( ! is_array( $state ) ) {
		return architrave_site_styles_raw();
	}
	return wp_json_encode( architrave_site_styles_clean( $state ) );
}

function architrave_site_style_starters() {
	if ( ! defined( 'ARCHITRAVE_PANEL_FILE' ) ) {
		return array();
	}
	$dir = plugin_dir_path( ARCHITRAVE_PANEL_FILE ) . 'starters/';
	$out = array();
	foreach ( array( 'book', 'soft', 'still', 'essay', 'clear' ) as $slug ) {
		$file = $dir . $slug . '.json';
		if ( ! file_exists( $file ) ) {
			continue;
		}
		$record = json_decode( (string) file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- the plugin's own file
		if ( is_array( $record ) && ! empty( $record['label'] ) ) {
			$out[ $slug ] = $record;
		}
	}
	return $out;
}

function architrave_site_styles_add_starters( $state, &$versions ) {
	$labels = array();
	foreach ( $state['styles'] as $existing ) {
		$labels[ strtolower( $existing['label'] ) ] = $existing['id'];
	}
	$map = isset( $state['starters'] ) && is_array( $state['starters'] ) ? $state['starters'] : array();
	foreach ( architrave_site_style_starters() as $slug => $record ) {
		if ( isset( $map[ $slug ] ) ) {
			continue;
		}
		$named = strtolower( (string) $record['label'] );
		if ( isset( $labels[ $named ] ) ) {
			$map[ $slug ] = $labels[ $named ];
			continue;
		}
		if ( count( $state['styles'] ) >= 24 ) {
			return new WP_Error( 'architrave_too_many', __( 'The site holds 24 styles. Remove one before publishing another.', 'vibetiles' ), array( 'status' => 400 ) );
		}
		$record['id'] = 'site-' . strtolower( base_convert( (string) time(), 10, 36 ) ) . strtolower( wp_generate_password( 12, false ) );
		$clean        = architrave_site_style_record( $record );
		if ( null === $clean ) {
			continue;
		}
		$state['styles'][]       = $clean;
		$map[ $slug ]            = $clean['id'];
		$labels[ $named ]        = $clean['id'];
		if ( is_array( $state['readers'] ) ) {
			$state['readers'][] = $clean['id'];
		}
		architrave_style_versions_note( $versions, $clean['id'], null, false, $clean );
	}
	$state['starters'] = $map;
	return $state;
}

function architrave_site_styles_seed() {
	if ( get_option( 'architrave_panel_starters_seeded', false ) || '' !== (string) get_option( 'architrave_panel_site_styles', '' ) ) {
		return;
	}
	architrave_site_styles_transaction( static function ( $raw ) {
		$seeded = architrave_site_styles_read_option( 'architrave_panel_starters_seeded' );
		if ( is_wp_error( $seeded ) || '1' === $seeded ) {
			return $seeded;
		}
		if ( '' === $raw ) {
			$versions = architrave_site_styles_read_option( 'architrave_panel_style_versions' );
			if ( is_wp_error( $versions ) ) {
				return $versions;
			}
			$versions         = architrave_style_versions_decode( $versions );
			$state            = architrave_site_styles_decode( $raw );
			$state['readers'] = array();
			$added            = architrave_site_styles_add_starters( $state, $versions );
			if ( is_wp_error( $added ) ) {
				return $added;
			}
			if ( ! empty( $added['styles'] ) ) {
				$written = architrave_site_styles_write( $added );
				if ( is_wp_error( $written ) ) {
					return $written;
				}
				if ( ! architrave_site_styles_store_option( 'architrave_panel_style_versions', wp_json_encode( $versions ), 'no' ) ) {
					return architrave_site_styles_write_error();
				}
			}
		}
		return architrave_site_styles_store_option( 'architrave_panel_starters_seeded', '1', 'no' ) ? true : architrave_site_styles_write_error();
	} );
}
add_action( 'init', 'architrave_site_styles_seed', 5 );

function architrave_site_styles_may_publish() {
	return current_user_can( 'edit_theme_options' );
}

function architrave_site_styles_sees_drafts() {
	return architrave_site_styles_may_publish() && ! architrave_as_reader();
}

function architrave_site_styles_public( $state ) {
	if ( ! isset( $state['styles'] ) || ! is_array( $state['styles'] ) ) {
		return $state;
	}
	$shown           = array_merge( isset( $state['readers'] ) && is_array( $state['readers'] ) ? $state['readers'] : array(), array( isset( $state['default'] ) ? (string) $state['default'] : '' ) );
	$state['styles'] = array_values(
		array_filter(
			$state['styles'],
			static function ( $style ) use ( $shown ) {
				return isset( $style['id'] ) && in_array( $style['id'], $shown, true );
			}
		)
	);
	unset( $state['starters'] );
	return $state;
}

function architrave_site_styles_routes() {
	register_rest_route(
		'architrave/v1',
		'/site-styles',
		array(
			array(
				'methods'             => WP_REST_Server::READABLE,
				'permission_callback' => '__return_true',
				'callback'            => static function () {
					$state = architrave_site_styles();
					return rest_ensure_response( architrave_site_styles_sees_drafts() ? architrave_site_styles_with_revisions( $state ) : architrave_site_styles_public( $state ) );
				},
			),
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'permission_callback' => 'architrave_site_styles_may_publish',
				'callback'            => 'architrave_site_styles_handle',

				'args'                => array(
					'action'   => array(
						'required' => true,
						'type'     => 'string',
						'enum'     => array( 'publish', 'update', 'remove', 'forget', 'default', 'start', 'readers', 'readers-copy', 'button', 'starters' ),
					),
					'id'       => array( 'type' => 'string' ),
					'name'     => array( 'type' => 'string' ),
					'key'      => array( 'type' => 'string' ),
					'record'   => array( 'type' => 'object' ),
					'ids'      => array(
						'type'  => 'array',
						'items' => array( 'type' => 'string' ),
					),
					'settings' => array( 'type' => 'object' ),
					'stamp'    => array(
						'type'    => 'integer',
						'minimum' => 0,
					),
					'revision' => array(
						'type'    => 'string',
						'pattern' => '^[0-9a-f]{64}$',
					),
					'default'  => array( 'description' => 'Whether the published style becomes the site default.' ),
					'on'       => array( 'description' => 'Whether readers may copy a style.' ),
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'architrave_site_styles_routes' );

define( 'ARCHITRAVE_PREVIEW_DAYS', 7 );

function architrave_preview_links() {
	$raw  = json_decode( (string) get_option( 'architrave_panel_preview_links', '{}' ), true );
	$out  = array();
	$now  = time();
	foreach ( is_array( $raw ) ? $raw : array() as $id => $link ) {
		if ( is_string( $id ) && preg_match( '/^[a-z0-9]{16}$/', $id ) && is_array( $link ) && isset( $link['until'], $link['record'] ) && (int) $link['until'] > $now ) {
			$out[ $id ] = $link;
		}
	}
	return $out;
}

function architrave_preview_list() {
	$out = array();
	foreach ( architrave_preview_links() as $id => $link ) {
		$out[] = array(
			'id'    => $id,
			'name'  => (string) $link['name'],
			'until' => (int) $link['until'],
		);
	}
	usort( $out, static function ( $a, $b ) { return $b['until'] - $a['until']; } );
	return $out;
}

function architrave_preview_routes() {
	register_rest_route(
		'architrave/v1',
		'/site-styles/previews',
		array(
			array(
				'methods'             => WP_REST_Server::READABLE,
				'permission_callback' => 'architrave_site_styles_may_publish',
				'callback'            => static function () {
					return rest_ensure_response( architrave_preview_list() );
				},
			),
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'permission_callback' => 'architrave_site_styles_may_publish',
				'args'                => array(
					'record' => array(
						'type'     => 'object',
						'required' => true,
					),
					'name'   => array( 'type' => 'string' ),
				),
				'callback'            => static function ( $request ) {
					$name  = isset( $request['name'] ) ? mb_substr( sanitize_text_field( (string) $request['name'] ), 0, 60 ) : '';
					$given = is_array( $request['record'] ) ? $request['record'] : array();
					$given['id']    = 'site-preview';
					$given['label'] = '' !== $name ? $name : __( 'Style', 'vibetiles' );
					$record = architrave_site_style_record( $given, true );
					if ( ! $record ) {
						return new WP_Error( 'architrave_no_record', __( 'That is no style.', 'vibetiles' ), array( 'status' => 400 ) );
					}
					$links = architrave_preview_links();
					if ( count( $links ) >= 20 ) {
						return new WP_Error( 'architrave_too_many', __( 'Stop a preview link before making another.', 'vibetiles' ), array( 'status' => 400 ) );
					}
					$id           = strtolower( wp_generate_password( 16, false, false ) );
					$links[ $id ] = array(
						'name'   => '' !== $name ? $name : __( 'Style', 'vibetiles' ),
						'until'  => time() + ARCHITRAVE_PREVIEW_DAYS * DAY_IN_SECONDS,
						'record' => $record,
					);
					update_option( 'architrave_panel_preview_links', wp_json_encode( $links ), false );
					return rest_ensure_response(
						array(
							'id'    => $id,
							'links' => architrave_preview_list(),
						)
					);
				},
			),
		)
	);
	register_rest_route(
		'architrave/v1',
		'/site-styles/previews/(?P<id>[a-z0-9]{16})',
		array(
			'methods'             => WP_REST_Server::DELETABLE,
			'permission_callback' => 'architrave_site_styles_may_publish',
			'callback'            => static function ( $request ) {
				$links = architrave_preview_links();
				unset( $links[ (string) $request['id'] ] );
				update_option( 'architrave_panel_preview_links', wp_json_encode( $links ), false );
				return rest_ensure_response( architrave_preview_list() );
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_preview_routes' );

function architrave_reader_counts_forget() {
	if ( false !== get_option( 'architrave_panel_reader_counts' ) || false !== get_option( 'architrave_panel_count_readers' ) ) {
		delete_option( 'architrave_panel_reader_counts' );
		delete_option( 'architrave_panel_count_readers' );
	}
}
add_action( 'admin_init', 'architrave_reader_counts_forget' );
add_action( 'rest_api_init', 'architrave_reader_counts_forget' );

function architrave_preview_asked() {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a read-only view of a style, by an unguessable id.
	$id = isset( $_GET['ldp-preview'] ) ? sanitize_key( wp_unslash( $_GET['ldp-preview'] ) ) : '';
	if ( '' === $id ) {
		return null;
	}
	$links = architrave_preview_links();
	if ( ! isset( $links[ $id ] ) ) {
		return array( 'ended' => true );
	}
	$record          = $links[ $id ]['record'];
	$record['id']    = 'site-pv' . substr( $id, 0, 12 );
	$record['label'] = (string) $links[ $id ]['name'];
	return array(
		'id'     => $record['id'],
		'name'   => (string) $links[ $id ]['name'],
		'until'  => (int) $links[ $id ]['until'],
		'record' => $record,
	);
}

function architrave_preview_no_cache() {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a view of the page; it saves nothing.
	if ( ! isset( $_GET['ldp-preview'] ) ) {
		return;
	}
	if ( ! defined( 'DONOTCACHEPAGE' ) ) {
		define( 'DONOTCACHEPAGE', true ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- the cache plugins' own name for it.
	}
	nocache_headers();
	header( 'Cache-Control: no-store, no-cache, must-revalidate, max-age=0, private', true );
}
add_action( 'send_headers', 'architrave_preview_no_cache' );

function architrave_site_style_route() {
	register_rest_route(
		'architrave/v1',
		'/site-styles/(?P<id>site-[a-z0-9]{1,24})',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'permission_callback' => '__return_true',
			'callback'            => static function ( $request ) {
				$id = (string) $request['id'];
				$state = architrave_site_styles();
				if ( ! architrave_site_styles_sees_drafts() ) {
					$state = architrave_site_styles_public( $state );
				}
				foreach ( $state['styles'] as $record ) {
					if ( $record['id'] === $id ) {
						return rest_ensure_response( $record );
					}
				}
				return new WP_Error( 'architrave_no_style', __( 'No such style.', 'vibetiles' ), array( 'status' => 404 ) );
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_site_style_route' );

function architrave_site_styles_schema_route() {
	register_rest_route(
		'architrave/v1',
		'/site-styles/schema',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'permission_callback' => '__return_true',
			'callback'            => static function () {
				$file   = __DIR__ . '/style-schema.json' ;
				$record = file_exists( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : null; // phpcs:ignore WordPressVIPMinimum.Performance.FetchingRemoteData.FileGetContentsUnknown
				$gfile  = __DIR__ . '/style-guide.json' ;
				$guide  = file_exists( $gfile ) ? json_decode( (string) file_get_contents( $gfile ), true ) : null; // phpcs:ignore WordPressVIPMinimum.Performance.FetchingRemoteData.FileGetContentsUnknown
				return rest_ensure_response(
					array(
						'about'   => 'A style is a record of dials, switches, type roles and colours. Every key is optional; a missing one rests on the base style. Values are the ids listed under record; a field marked boolean takes true or false, hex takes a colour like #f4efe6, and roles holds one table per type role (title, headings, body, quote, meta, interface, code) with the fields listed for it; a field left out is the theme\'s own. colours holds light and dark, each with the seven colours named for their job (background, background2, card, text, mutedText, accent, highlight) and the button\'s and the roles\' own; leave out what you do not need. Write architrave 3. guide.typography says what each role styles and what each step means; guide.rules says what each colour is for.',
						'read'    => array(
							'all' => rest_url( 'architrave/v1/site-styles' ),
							'one' => rest_url( 'architrave/v1/site-styles/{id}' ),
						),
						'write'   => array(
							'url'     => rest_url( 'architrave/v1/site-styles' ),
							'method'  => 'POST',
							'auth'    => 'An application password of a user who may edit theme options, as HTTP Basic auth; or a logged-in cookie with an X-WP-Nonce header.',
							'actions' => array(
								'publish' => array( 'record' => 'the record', 'name' => 'the tile\'s name (optional, else record.label)', 'default' => 'true to make it what a first visit opens in (optional)' ),
								'update'  => array( 'id' => 'a site-… id', 'record' => 'the record that replaces it' ),
								'remove'  => array( 'id' => 'a site-… id' ),
								'default' => array( 'id' => 'a site-… id, or "" for none' ),
							),
							'answer'  => 'The whole state: { styles: [...], default: id }.',
						),
						'link'    => array(
							'named'   => home_url( '/?style={id}' ),
							'carried' => home_url( '/#style={base64url of the record JSON}' ),
						),
						'record'  => $record,

						'guide'   => $guide,
					)
				);
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_site_styles_schema_route' );

function architrave_publish_key( $request ) {
	$key = (string) $request->get_param( 'key' );
	return preg_match( '/^own-[a-z0-9]{1,24}$/', $key ) ? get_current_user_id() . ':' . $key : '';
}

function architrave_publish_keys() {
	$keys = get_option( 'architrave_panel_publish_keys', array() );
	return is_array( $keys ) ? $keys : array();
}

function architrave_publish_keys_store( $keys, $state ) {
	$on   = array_map( static function ( $style ) { return $style['id']; }, isset( $state['styles'] ) && is_array( $state['styles'] ) ? $state['styles'] : array() );
	$live = array();
	$gone = array();
	foreach ( $keys as $name => $id ) {
		if ( '' === $id ) {
			$gone[ $name ] = '';
		} elseif ( in_array( $id, $on, true ) ) {
			$live[ $name ] = $id;
		}
	}
	update_option( 'architrave_panel_publish_keys', $live + array_slice( $gone, -100, null, true ), false );
}

function architrave_site_styles_handle( $request ) {
	$written = architrave_site_styles_transaction( static function ( $raw ) use ( $request ) {
		return architrave_site_styles_apply_request( $request, architrave_site_styles_decode( $raw ) );
	} );
	if ( is_wp_error( $written ) ) {
		return $written;
	}
	$action = $request->get_param( 'action' );
	if ( 'update' === $action ) {
		architrave_site_styles_purge_soon();
	} elseif ( 'start' !== $action ) {
		architrave_site_styles_purge();
	}
	$out = architrave_site_styles_with_revisions( $written );
	if ( 'publish' === $action && isset( $GLOBALS['architrave_published'] ) ) {
		$out['published'] = $GLOBALS['architrave_published'];
	}
	return rest_ensure_response( $out );
}

function architrave_site_styles_apply_request( $request, $state ) {
	$action   = (string) $request->get_param( 'action' );
	$id       = (string) $request->get_param( 'id' );
	$record   = $request->get_param( 'record' );
	$stamp    = $request->get_param( 'stamp' );
	$revision = $request->get_param( 'revision' );
	$conflict = null !== $stamp && (int) $stamp !== $state['stamp'];
	if ( null !== $revision && in_array( $action, array( 'update', 'remove' ), true ) ) {
		$conflict = true;
		foreach ( $state['styles'] as $existing ) {
			if ( $existing['id'] === $id ) {
				$conflict = $revision !== architrave_site_style_revision( $existing );
				break;
			}
		}
	}
	if ( $conflict ) {
		return new WP_Error(
			'architrave_styles_conflict',
			__( 'The site styles changed before this save. Please review the latest styles and try again.', 'vibetiles' ),
			array( 'status' => 409, 'state' => architrave_site_styles_with_revisions( $state ) )
		);
	}
	$versions = null;

	if ( 'forget' === $action ) {
		$keys = architrave_publish_keys();
		$key  = architrave_publish_key( $request );
		if ( '' === $key ) {
			return $state;
		}
		$id = isset( $keys[ $key ] ) ? $keys[ $key ] : '';

		unset( $keys[ $key ] );
		$keys[ $key ] = '';
		architrave_publish_keys_store( $keys, $state );
		if ( '' === $id ) {
			return $state;
		}
		$action = 'remove';
	}
	if ( in_array( $action, array( 'publish', 'update', 'remove', 'start', 'starters' ), true ) ) {
		$raw = architrave_site_styles_read_option( 'architrave_panel_style_versions' );
		if ( is_wp_error( $raw ) ) {
			return $raw;
		}
		$versions = architrave_style_versions_decode( $raw );
	}

	switch ( $action ) {
		case 'publish':
			if ( ! is_array( $record ) ) {
				return new WP_Error( 'architrave_no_record', __( 'No style was sent.', 'vibetiles' ), array( 'status' => 400 ) );
			}

			$key  = architrave_publish_key( $request );
			$keys = architrave_publish_keys();
			if ( '' !== $key && isset( $keys[ $key ] ) ) {
				if ( '' === $keys[ $key ] ) {
					$GLOBALS['architrave_published'] = '';
					return $state;
				}
				foreach ( $state['styles'] as $existing ) {
					if ( $existing['id'] === $keys[ $key ] ) {
						$GLOBALS['architrave_published'] = $existing['id'];
						return $state;
					}
				}
			}

			if ( isset( $state['styles'] ) && is_array( $state['styles'] ) && count( $state['styles'] ) >= 24 ) {
				return new WP_Error( 'architrave_too_many', __( 'The site holds 24 styles. Remove one before publishing another.', 'vibetiles' ), array( 'status' => 400 ) );
			}
			$name = trim( (string) $request->get_param( 'name' ) );
			if ( '' !== $name ) {
				$record['label'] = $name;
			}
			$record['id'] = 'site-' . strtolower( base_convert( (string) time(), 10, 36 ) ) . strtolower( wp_generate_password( 12, false ) );
			$clean        = architrave_site_style_record( $record, true );
			if ( null === $clean ) {
				return new WP_Error( 'architrave_bad_record', __( 'That is not a style.', 'vibetiles' ), array( 'status' => 400 ) );
			}
			$state['styles'][] = $clean;
			$GLOBALS['architrave_published'] = $clean['id'];
			if ( '' !== $key ) {
				unset( $keys[ $key ] );
				$keys[ $key ] = $clean['id'];
				architrave_publish_keys_store( $keys, $state );
			}
			architrave_style_versions_note( $versions, $clean['id'], null, false, $clean );

			if ( rest_sanitize_boolean( $request->get_param( 'default' ) ) ) {
				$state['default'] = $clean['id'];
			}
			break;

		case 'update':
			if ( ! is_array( $record ) ) {
				return new WP_Error( 'architrave_no_record', __( 'No style was sent.', 'vibetiles' ), array( 'status' => 400 ) );
			}
			$found = false;
			foreach ( $state['styles'] as $i => $existing ) {
				if ( $existing['id'] === $id ) {
					$record['id'] = $id;
					if ( empty( $record['label'] ) ) {
						$record['label'] = $existing['label'];
					}
					$clean = architrave_site_style_record( $record, true );
					if ( null === $clean ) {
						return new WP_Error( 'architrave_bad_record', __( 'That is not a style.', 'vibetiles' ), array( 'status' => 400 ) );
					}
					architrave_style_versions_note( $versions, $id, $existing );
					$state['styles'][ $i ] = $clean;
					$found                 = true;
				}
			}
			if ( ! $found ) {
				return new WP_Error( 'architrave_no_style', __( 'No such style.', 'vibetiles' ), array( 'status' => 404 ) );
			}
			break;

		case 'remove':

			$state['styles'] = array_values(
				array_filter(
					$state['styles'],
					static function ( $existing ) use ( $id ) {
						return $existing['id'] !== $id;
					}
				)
			);
			if ( $state['default'] === $id ) {
				$state['default'] = '';
			}
			architrave_style_versions_note( $versions, $id, null, true );
			break;

		case 'default':
			$state['default'] = $id;
			break;

		case 'start':

			$found = false;
			foreach ( $state['styles'] as $existing ) {
				$found = $found || $existing['id'] === $id;
			}
			if ( ! $found || ! is_array( $record ) ) {
				return new WP_Error( 'architrave_no_style', __( 'No such style.', 'vibetiles' ), array( 'status' => 404 ) );
			}
			$record['id'] = $id;
			$clean        = architrave_site_style_record( $record, true );
			if ( null === $clean ) {
				return new WP_Error( 'architrave_bad_record', __( 'That is not a style.', 'vibetiles' ), array( 'status' => 400 ) );
			}
			$versions['start'][ $id ] = $clean;
			break;

		case 'readers':
			$ids              = $request->get_param( 'ids' );
			$state['readers'] = is_array( $ids ) ? array_values( $ids ) : array();
			$default          = $request->get_param( 'default' );
			if ( is_string( $default ) ) {
				$state['default'] = $default;
			}
			break;

		case 'readers-copy':
			$state['readersCopy'] = rest_sanitize_boolean( $request->get_param( 'on' ) );
			break;

		case 'button':
			$state['button'] = architrave_site_styles_button( $request->get_param( 'settings' ) );
			break;

		case 'starters':

			$added = architrave_site_styles_add_starters( $state, $versions );
			if ( is_wp_error( $added ) ) {
				return $added;
			}
			$state = $added;
			break;

		default:
			return new WP_Error( 'architrave_no_action', __( 'Nothing to do.', 'vibetiles' ), array( 'status' => 400 ) );
	}

	if ( null !== $versions && ! architrave_site_styles_store_option( 'architrave_panel_style_versions', wp_json_encode( $versions ), 'no' ) ) {
		return architrave_site_styles_write_error();
	}
	return architrave_site_styles_write( $state );
}

function architrave_site_styles_purge() {
	wp_clear_scheduled_hook( 'architrave_site_styles_purge' );
	do_action( 'edge_cache_purge_domain' );
}
add_action( 'architrave_site_styles_purge', 'architrave_site_styles_purge' );

function architrave_site_styles_purge_soon() {
	wp_clear_scheduled_hook( 'architrave_site_styles_purge' );
	wp_schedule_single_event( time() + 60, 'architrave_site_styles_purge' );
}

function architrave_as_reader() {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a view of the page; it saves nothing.
	return isset( $_GET['ldp-as-reader'] ) && architrave_site_styles_may_publish();
}

function architrave_storage_aside_script( $seed, $shared = false ) {
	$script = <<<'JS'
(function (seed, shared) {
	function snapshot(storage) {
		var copy = Object.create(null);
		for (var i = 0; i < storage.length; i++) {
			var key = storage.key(i);
			copy[key] = storage.getItem(key);
		}
		return copy;
	}
	var data = Object.create(null);
	if (seed) {
		try { data = snapshot(window.localStorage); } catch (e) { /* storage is unavailable */ }
	}
	var memory = {
		getItem: function (key) { return String(key) in data ? data[key] : null; },
		setItem: function (key, value) { data[key] = String(value); },
		removeItem: function (key) { delete data[key]; },
		clear: function () { data = Object.create(null); },
		key: function (index) {
			var key = Object.keys(data)[index];
			return key === undefined ? null : key;
		}
	};
	Object.defineProperty(memory, 'length', { get: function () { return Object.keys(data).length; } });

	var isolated = false;
	try {
		Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return memory; } });
		isolated = window.localStorage === memory;
	} catch (e) { /* the browser blocked the replacement */ }
	if (shared) {
		window.architraveSharedPreviewStorage = isolated;
		return;
	}
	if (isolated) return;

	/* NEVER THE REAL STORAGE (2026-12-21, Manuel with Codex): where the browser kept its own localStorage, the old way
	   cleared it and wrote a copy back on leaving, so what another tab saved meanwhile was lost. Now the methods of that
	   one Storage answer from the memory instead; the real one is read once, never written. */
	try {
		var real = window.localStorage, P = window.Storage && Storage.prototype;
		if (!P || !real) return;
		['getItem', 'setItem', 'removeItem', 'clear', 'key'].forEach(function (name) {
			var own = P[name];
			Object.defineProperty(P, name, { configurable: true, writable: true, value: function () { return this === real ? memory[name].apply(memory, arguments) : own.apply(this, arguments); } });
		});
		var len = Object.getOwnPropertyDescriptor(P, 'length');
		if (len && len.get) Object.defineProperty(P, 'length', { configurable: true, get: function () { return this === real ? memory.length : len.get.call(this); } });
	} catch (e) { /* storage is unavailable */ }
})
JS;
	return $script . ( $seed ? '(true,' : '(false,' ) . ( $shared ? 'true);' : 'false);' );
}

function architrave_as_reader_head() {
	if ( ! architrave_as_reader() ) {
		return;
	}
	$words = array(
		'bar' => __( 'Preview as Reader. Nothing you pick here is kept.', 'vibetiles' ),
	);
	wp_print_inline_script_tag( architrave_storage_aside_script( false ) . 'window.architraveAsReader=true;document.documentElement.setAttribute("data-ldp-as-reader","");document.addEventListener("DOMContentLoaded",function(){var b=document.createElement("div");b.className="ldp-preview-bar";b.setAttribute("role","status");b.textContent=' . wp_json_encode( $words['bar'] ) . ';document.body.appendChild(b);});' );
}
add_action( 'wp_head', 'architrave_as_reader_head', 0 );

function architrave_try_head() {
	if ( ! function_exists( 'architrave_panel_try' ) || ! architrave_panel_try() ) {
		return;
	}
	wp_print_inline_script_tag( architrave_storage_aside_script( true ) . 'window.architravePanelTry=true;document.documentElement.setAttribute("data-ldp-try","");' );
}
add_action( 'wp_head', 'architrave_try_head', 0 );

function architrave_dock_head() {
	if ( ! function_exists( 'architrave_panel_dock_frame' ) || ! architrave_panel_dock_frame() ) {
		return;
	}

	$session = '(function(){var d=Object.create(null);try{for(var i=0;i<sessionStorage.length;i++){var k=sessionStorage.key(i);d[k]=sessionStorage.getItem(k);}}catch(e){}var m={getItem:function(k){return String(k) in d?d[k]:null;},setItem:function(k,v){d[k]=String(v);},removeItem:function(k){delete d[k];},clear:function(){d=Object.create(null);},key:function(i){var k=Object.keys(d)[i];return k===undefined?null:k;}};Object.defineProperty(m,"length",{get:function(){return Object.keys(d).length;}});try{Object.defineProperty(window,"sessionStorage",{configurable:true,get:function(){return m;}});}catch(e){}})();';
	wp_print_inline_script_tag( architrave_storage_aside_script( true ) . $session . 'window.architraveDockFrame=true;document.documentElement.setAttribute("data-ldp-dock-frame","");' );
}
add_action( 'wp_head', 'architrave_dock_head', 0 );

function architrave_shared_preview_head() {
	if ( architrave_preview_asked() ) {
		wp_print_inline_script_tag( architrave_storage_aside_script( true, true ) );
	}
}
add_action( 'wp_head', 'architrave_shared_preview_head', 1 );

function architrave_site_styles_print() {
	if ( ! wp_script_is( 'architrave-presets', 'enqueued' ) ) {
		return;
	}
	$state   = architrave_site_styles();

	if ( ! architrave_site_styles_sees_drafts() ) {
		$state = architrave_site_styles_public( $state );
	}
	$preview = architrave_preview_asked();
	if ( $preview ) {

		if ( empty( $preview['ended'] ) ) {
			$state['styles'][] = $preview['record'];
			unset( $preview['record'] );
		}
		$state['preview'] = $preview;
	}

	$try = function_exists( 'architrave_panel_try' ) && architrave_panel_try();
	$try = $try || ( function_exists( 'architrave_panel_dock_frame' ) && architrave_panel_dock_frame() );
	$can_publish = ! $preview && ! $try && architrave_site_styles_may_publish() && ! architrave_as_reader();
	$script = 'window.architraveSiteStyles = ' . wp_json_encode( $can_publish ? architrave_site_styles_with_revisions( $state ) : $state ) . ';';
	if ( $preview || ( ! $can_publish && ! $try ) ) {
		$script .= 'window.architravePanelReader = true;';
	}
	if ( $can_publish ) {

		$script .= 'window.architravePublish = ' . wp_json_encode(
			array(
				'url'   => rest_url( 'architrave/v1/site-styles' ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
				'user'  => get_current_user_id(),
				'ajax'  => admin_url( 'admin-ajax.php' ),
			)
		) . ';';
	}

	$paint = architrave_first_paint();
	$plain = architrave_first_paint_plain_page();
	$script .= 'window.architraveFirstPaint = ' . wp_json_encode(
		array(
			'key'     => function_exists( 'architrave_panel_has_host' ) && architrave_panel_has_host() ? architrave_first_paint_key() : '',
			'printed' => null !== $paint,
			'attrs'   => $paint ? array_keys( $paint['attrs'] ) : array(),
			'props'   => $paint ? array_keys( $paint['props'] ) : array(),
			'capture' => architrave_first_paint_capturing(),
			'frame'   => $plain && architrave_site_styles_may_publish() ? add_query_arg( array( 'ldp-as-reader' => '1', 'ldp-capture' => '1' ), home_url( '/' ) ) : '',
			'url'     => $plain && architrave_site_styles_may_publish() ? rest_url( 'architrave/v1/first-paint' ) : '',
		)
	) . ';';
	if ( null !== $paint ) {

		$script .= '(function(){try{var d=document.documentElement,D=' . wp_json_encode( '' !== $state['default'] ? $state['default'] : 'standard' ) . ',s=localStorage.getItem("architrave-style"),t=localStorage.getItem("architrave-style-tweaks"),a=localStorage.getItem("architrave-accent");'
			. 'if((s&&s!==D)||(t&&t.indexOf("\""+D+"\"")!==-1)||a==="off"||/[?&#]style=/.test(location.search+location.hash)){d.setAttribute("data-ldp-settling","");setTimeout(function(){d.removeAttribute("data-ldp-settling");},2000);}}catch(e){}})();';
	}
	wp_add_inline_script( 'architrave-presets', $script, 'before' );
}
add_action( 'wp_enqueue_scripts', 'architrave_site_styles_print', 11 );

const ARCHITRAVE_FIRST_PAINT_OPTION = 'architrave_panel_first_paint';

function architrave_first_paint_key() {
	static $key = null;
	if ( null !== $key ) {
		return $key;
	}
	$state  = architrave_site_styles();
	$record = '';
	foreach ( $state['styles'] as $style ) {
		if ( isset( $style['id'] ) && $style['id'] === $state['default'] ) {
			$record = wp_json_encode( $style );
			break;
		}
	}
	$plugin = defined( 'ARCHITRAVE_PANEL_VERSION' ) ? ARCHITRAVE_PANEL_VERSION : '';
	$theme  = wp_get_theme()->get( 'Version' );
	$key    = md5( $record . '|' . $plugin . '|' . $theme . '|host' );
	return $key;
}

function architrave_first_paint_plain_page() {
	if ( ! function_exists( 'architrave_panel_has_host' ) || ! architrave_panel_has_host() ) {
		return false;
	}
	if ( architrave_preview_asked() || architrave_as_reader() ) {
		return false;
	}
	if ( function_exists( 'architrave_panel_try' ) && architrave_panel_try() ) {
		return false;
	}
	if ( function_exists( 'architrave_panel_dock_frame' ) && architrave_panel_dock_frame() ) {
		return false;
	}
	if ( is_admin() || is_customize_preview() ) {
		return false;
	}
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a view of the page; it saves nothing.
	if ( isset( $_GET['style'] ) ) {
		return false;
	}
	return true;
}

function architrave_first_paint() {
	static $paint = false;
	if ( false !== $paint ) {
		return $paint;
	}
	$paint = null;
	if ( ! architrave_first_paint_plain_page() ) {
		return $paint;
	}
	$stored = get_option( ARCHITRAVE_FIRST_PAINT_OPTION, null );
	if ( ! is_array( $stored ) || ( $stored['key'] ?? '' ) !== architrave_first_paint_key() ) {
		return $paint;
	}
	$clean = architrave_first_paint_clean( $stored );
	if ( null === $clean || ( empty( $clean['attrs'] ) && empty( $clean['props'] ) && '' === $clean['css'] ) ) {
		return $paint;
	}
	$paint = $clean;
	return $paint;
}

function architrave_first_paint_printed() {
	return null !== architrave_first_paint();
}

function architrave_first_paint_clean( $raw ) {
	if ( ! is_array( $raw ) || ! isset( $raw['key'] ) || ! is_string( $raw['key'] ) || ! preg_match( '/^[a-f0-9]{32}$/', $raw['key'] ) ) {
		return null;
	}
	$attrs = array();
	foreach ( ( isset( $raw['attrs'] ) && is_array( $raw['attrs'] ) ) ? $raw['attrs'] : array() as $name => $value ) {
		if ( ! is_string( $name ) || ! preg_match( '/^data-[a-z0-9-]{1,60}$/', $name ) || 'data-theme' === $name || str_starts_with( $name, 'data-ldp-' ) ) {
			continue;
		}
		if ( ! is_string( $value ) || strlen( $value ) > 80 || ! preg_match( '/^[A-Za-z0-9 ._#%+-]*$/', $value ) ) {
			continue;
		}
		$attrs[ $name ] = $value;
		if ( count( $attrs ) >= 160 ) {
			break;
		}
	}
	$props = array();
	foreach ( ( isset( $raw['props'] ) && is_array( $raw['props'] ) ) ? $raw['props'] : array() as $name => $value ) {
		if ( ! is_string( $name ) || ! preg_match( '/^--[a-z0-9-]{1,60}$/', $name ) ) {
			continue;
		}
		if ( ! is_string( $value ) || strlen( $value ) > 400 || ! architrave_first_paint_value_ok( $value ) ) {
			continue;
		}
		$props[ $name ] = trim( $value );
		if ( count( $props ) >= 160 ) {
			break;
		}
	}
	$css = isset( $raw['css'] ) && is_string( $raw['css'] ) ? $raw['css'] : '';
	if ( strlen( $css ) > 65536 || ! architrave_first_paint_sheet_ok( $css ) ) {
		$css = '';
	}
	return array( 'key' => $raw['key'], 'attrs' => $attrs, 'props' => $props, 'css' => $css );
}

function architrave_first_paint_value_ok( $value ) {
	return (bool) preg_match( "/^[A-Za-z0-9 #%.,()+\\-*\\/_']*$/", $value )
		&& ! preg_match( '/\/\*|\*\/|url\(|image-set\(|src\(|expression\(|javascript:/i', $value );
}

function architrave_first_paint_sheet_ok( $css ) {
	if ( '' === $css ) {
		return true;
	}
	if ( ! preg_match_all( '/([^{}]+)\{([^{}]*)\}/', $css, $rules, PREG_SET_ORDER ) || '' !== trim( preg_replace( '/[^{}]+\{[^{}]*\}/', '', $css ) ) ) {
		return false;
	}
	foreach ( $rules as $rule ) {
		if ( ! preg_match( '/^[A-Za-z0-9 _\-.:#\[\]="$~^*|(),>+]+$/', $rule[1] ) ) {
			return false;
		}
		$depth = 0;
		$part  = '';
		$parts = array();
		foreach ( str_split( $rule[1] ) as $ch ) {
			$depth += ( '(' === $ch ) - ( ')' === $ch );
			if ( ',' === $ch && 0 === $depth ) {
				$parts[] = $part;
				$part    = '';
			} else {
				$part .= $ch;
			}
		}
		$parts[] = $part;
		foreach ( $parts as $sel ) {
			if ( ! str_starts_with( trim( $sel ), 'html:root[data-colours="on"]' ) ) {
				return false;
			}
		}
		foreach ( explode( ';', $rule[2] ) as $decl ) {
			if ( '' === trim( $decl ) ) {
				continue;
			}
			$pair = explode( ':', $decl, 2 );
			$prop = trim( $pair[0] );
			if ( 2 !== count( $pair ) || ! ( preg_match( '/^--[a-z0-9-]{1,60}$/', $prop ) || in_array( $prop, array( 'background-color', 'color-scheme' ), true ) ) || ! architrave_first_paint_value_ok( trim( $pair[1] ) ) ) {
				return false;
			}
		}
	}
	return true;
}

function architrave_first_paint_attributes( $output ) {
	$paint = architrave_first_paint();
	if ( null === $paint ) {
		return $output;
	}
	foreach ( $paint['attrs'] as $name => $value ) {
		$pair = ' ' . $name . '="' . esc_attr( $value ) . '"';
		if ( preg_match( '/ ' . preg_quote( $name, '/' ) . '="[^"]*"/', $output ) ) {
			$output = preg_replace( '/ ' . preg_quote( $name, '/' ) . '="[^"]*"/', $pair, $output, 1 );
		} else {
			$output .= $pair;
		}
	}
	$style = '';
	foreach ( $paint['props'] as $name => $value ) {
		$style .= ( '' === $style ? '' : ' ' ) . $name . ': ' . $value . ';';
	}
	if ( '' !== $style ) {
		$output .= ' style="' . esc_attr( $style ) . '"';
	}
	return $output;
}
add_filter( 'language_attributes', 'architrave_first_paint_attributes', 12 );

function architrave_first_paint_head() {
	$paint = architrave_first_paint();
	if ( null === $paint ) {
		return;
	}
	echo '<style id="architrave-first-paint-settling">:root[data-ldp-settling] body{visibility:hidden}</style>' . "\n";
	if ( '' !== $paint['css'] ) {
		echo '<style id="architrave-own-colours">' . $paint['css'] . "</style>\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- cleaned by architrave_first_paint_clean(), no closing tag can pass.
	}
}
add_action( 'wp_head', 'architrave_first_paint_head', 10 );

function architrave_first_paint_route() {
	register_rest_route(
		'architrave/v1',
		'/first-paint',
		array(
			'methods'             => WP_REST_Server::CREATABLE,
			'permission_callback' => 'architrave_site_styles_may_publish',
			'callback'            => static function ( $request ) {
				$raw   = $request->get_json_params();
				$clean = architrave_first_paint_clean( $raw );

				if ( null !== $clean && ( ( '' !== ( $raw['css'] ?? '' ) && '' === $clean['css'] ) || count( (array) ( $raw['attrs'] ?? array() ) ) !== count( $clean['attrs'] ) || count( (array) ( $raw['props'] ?? array() ) ) !== count( $clean['props'] ) ) ) {
					$clean = null;
				}
				if ( null === $clean ) {
					return new WP_Error( 'architrave_bad_paint', __( 'That is not a first paint.', 'vibetiles' ), array( 'status' => 400 ) );
				}
				if ( $clean['key'] !== architrave_first_paint_key() ) {
					return new WP_Error( 'architrave_old_paint', __( 'The site has changed since this was captured.', 'vibetiles' ), array( 'status' => 409 ) );
				}
				$before = get_option( ARCHITRAVE_FIRST_PAINT_OPTION, null );
				update_option( ARCHITRAVE_FIRST_PAINT_OPTION, $clean, true );
				if ( $before !== $clean ) {
					architrave_site_styles_purge();
				}
				return rest_ensure_response( array( 'key' => $clean['key'], 'attrs' => count( $clean['attrs'] ), 'props' => count( $clean['props'] ), 'css' => strlen( $clean['css'] ) ) );
			},
		)
	);
}
add_action( 'rest_api_init', 'architrave_first_paint_route' );

function architrave_first_paint_capturing() {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a view of the page; it saves nothing.
	return architrave_as_reader() && isset( $_GET['ldp-capture'] );
}

function architrave_first_paint_admin() {
	if ( ! architrave_site_styles_may_publish() || ! function_exists( 'architrave_panel_has_host' ) || ! architrave_panel_has_host() ) {
		return;
	}
	$key    = architrave_first_paint_key();
	$stored = get_option( ARCHITRAVE_FIRST_PAINT_OPTION, null );
	if ( is_array( $stored ) && ( $stored['key'] ?? '' ) === $key ) {
		return;
	}
	$say = wp_json_encode(
		array(
			'key'   => $key,
			'frame' => add_query_arg( array( 'ldp-as-reader' => '1', 'ldp-capture' => '1' ), home_url( '/' ) ),
			'url'   => rest_url( 'architrave/v1/first-paint' ),
			'nonce' => wp_create_nonce( 'wp_rest' ),
		),
		JSON_HEX_TAG | JSON_HEX_AMP
	);
	$script = <<<'JS'
(function (FP) {
	if (window.top !== window || !window.fetch || new URL(FP.frame, location.href).origin !== location.origin) return;
	var TRIES = 'architrave-first-paint-tries', DAY = 86400000;
	function start() {
		try {
			var t = JSON.parse(localStorage.getItem(TRIES) || 'null');
			if (!t || t.key !== FP.key || Date.now() - t.since > DAY) t = { key: FP.key, since: Date.now(), n: 0 };
			if (t.n >= 3) return;
			t.n++;
			localStorage.setItem(TRIES, JSON.stringify(t));
		} catch (e) { return; }
		var frame = document.createElement('iframe'), done = false;
		frame.setAttribute('aria-hidden', 'true');
		frame.tabIndex = -1;
		frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-9999px;top:0;border:0;opacity:0;pointer-events:none;';
		function finish() {
			if (done) return;
			done = true;
			window.removeEventListener('message', heard);
			if (frame.parentNode) frame.parentNode.removeChild(frame);
		}
		function heard(e) {
			if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || !e.data.architraveFirstPaint) return;
			var stamp = e.data.architraveFirstPaint;
			finish();
			if (stamp.key !== FP.key) return;
			fetch(FP.url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-WP-Nonce': FP.nonce }, body: JSON.stringify(stamp) })
				.then(function (r) { if (r.ok) localStorage.removeItem(TRIES); })
				.catch(function () { /* the next page asks again */ });
		}
		window.addEventListener('message', heard);
		setTimeout(finish, 20000);
		frame.src = FP.frame;
		document.body.appendChild(frame);
	}
	if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})
JS;
	wp_print_inline_script_tag( $script . '(' . $say . ');' );
}
add_action( 'admin_footer', 'architrave_first_paint_admin', 99 );

function architrave_site_styles_customize( $wp_customize ) {
	$wp_customize->add_section(
		'architrave_styles',
		array(
			'title'    => __( 'Styles', 'vibetiles' ),
			'priority' => 31,
		)
	);
	$setting = new class(
		$wp_customize,
		'architrave_panel_site_styles',
		array(
			'type'              => 'option',
			'default'           => architrave_site_styles_raw(),
			'sanitize_callback' => 'architrave_site_styles_sanitize',
			'transport'         => 'refresh',
		)
	) extends WP_Customize_Setting {
		protected function update( $value ) {
			$result = architrave_site_styles_transaction( static function ( $raw ) use ( $value ) {
				$before         = architrave_site_styles_decode( $raw );
				$state          = architrave_site_styles_decode( $value );
				$state['stamp'] = $before['stamp'];
				return architrave_site_styles_write( $state );
			} );
			if ( is_wp_error( $result ) ) {
				return false;
			}
			architrave_site_styles_purge();
			return true;
		}
	};
	$wp_customize->add_setting( $setting );
	$wp_customize->add_control(
		'architrave_panel_site_styles',
		array(
			'type'        => 'textarea',
			'section'     => 'architrave_styles',
			'label'       => __( 'Published styles', 'vibetiles' ),
			'description' => __( 'The styles every reader sees as tiles, and which one a first visit opens in. Publish a look from the Design panel on the site itself; this field shows what is published, and clearing it brings Standard back.', 'vibetiles' ),
		)
	);
}
add_action( 'customize_register', 'architrave_site_styles_customize' );
