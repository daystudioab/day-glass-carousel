<?php
/**
 * Elementor widget: DAY Glass Carousel.
 *
 * @package DAY_Glass_Carousel
 */

namespace DAY_Glass_Carousel;

use Elementor\Controls_Manager;
use Elementor\Group_Control_Typography;
use Elementor\Repeater;
use Elementor\Widget_Base;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class Widget extends Widget_Base {

	public function get_name() {
		return 'day-glass-carousel';
	}

	public function get_title() {
		return 'DAY Glass Carousel';
	}

	public function get_icon() {
		return 'eicon-slider-3d';
	}

	public function get_categories() {
		return array( 'general' );
	}

	public function get_keywords() {
		return array( 'karusell', 'carousel', 'glas', 'glass', 'webgl', 'hero', 'day' );
	}

	public function get_script_depends() {
		return array( 'day-glass-carousel' );
	}

	public function get_style_depends() {
		return array( 'day-glass-carousel' );
	}

	/* ------------------------------------------------------------------ */
	/* Controls                                                           */
	/* ------------------------------------------------------------------ */

	private function slider( $id, $label, $min, $max, $step, $default, $description = '', $condition = array() ) {
		$args = array(
			'label'   => $label,
			'type'    => Controls_Manager::SLIDER,
			'range'   => array( 'px' => array( 'min' => $min, 'max' => $max, 'step' => $step ) ),
			'default' => array( 'size' => $default ),
		);
		if ( $description ) {
			$args['description'] = $description;
		}
		if ( $condition ) {
			$args['condition'] = $condition;
		}
		$this->add_control( $id, $args );
	}

	private function default_cards() {
		$ph = function ( $size, $format ) {
			return array( 'type' => 'placeholder', 'size' => $size, 'format' => $format );
		};
		return array(
			$ph( 'm', '4:5' ),
			array(
				'type'       => 'text',
				'size'       => 'm',
				'format'     => '1:1',
				'headline'   => "Human design,\nAI-powered.",
				'line'       => 'DAY Studio',
				'card_bg'    => '#FF8888',
				'card_color' => '#2C2E30',
			),
			$ph( 'l', '4:3' ),
			$ph( 's', '1:1' ),
			$ph( 'm', '2:3' ),
			array(
				'type'       => 'text',
				'size'       => 's',
				'format'     => '4:5',
				'headline'   => 'D A Y',
				'line'       => 'Since 2015',
				'card_bg'    => '#2C2E30',
				'card_color' => '#ECECE9',
			),
			$ph( 'l', '4:5' ),
			$ph( 'm', '16:9' ),
			$ph( 's', '3:4' ),
			$ph( 'm', '1:1' ),
		);
	}

	protected function register_controls() {

		/* Cards ----------------------------------------------------------- */
		$this->start_controls_section( 'section_cards', array( 'label' => 'Kort' ) );

		$r = new Repeater();

		$r->add_control(
			'type',
			array(
				'label'   => 'Typ',
				'type'    => Controls_Manager::SELECT,
				'default' => 'image',
				'options' => array(
					'image'       => 'Bild',
					'video'       => 'Video',
					'text'        => 'Textkort',
					'placeholder' => 'Platshållare',
				),
			)
		);

		$r->add_control(
			'image',
			array(
				'label'     => 'Bild',
				'type'      => Controls_Manager::MEDIA,
				'condition' => array( 'type' => 'image' ),
			)
		);

		$r->add_control(
			'video',
			array(
				'label'       => 'Videofil',
				'type'        => Controls_Manager::MEDIA,
				'media_types' => array( 'video' ),
				'description' => 'MP4 (H.264), ljudlös, 5–10 s, helst 720p och under 3 MB.',
				'condition'   => array( 'type' => 'video' ),
			)
		);

		$r->add_control(
			'video_url',
			array(
				'label'       => 'Eller video-URL',
				'type'        => Controls_Manager::TEXT,
				'placeholder' => 'https://…/klipp.mp4',
				'description' => 'Extern video måste tillåta CORS. Filer i mediebiblioteket fungerar alltid.',
				'condition'   => array( 'type' => 'video' ),
			)
		);

		$r->add_control(
			'poster',
			array(
				'label'       => 'Stillbild (poster)',
				'type'        => Controls_Manager::MEDIA,
				'description' => 'Visas innan videon laddat, i mobil och vid minskad rörelse.',
				'condition'   => array( 'type' => 'video' ),
			)
		);

		$r->add_control(
			'alt',
			array(
				'label'       => 'Alt-text',
				'type'        => Controls_Manager::TEXT,
				'description' => 'Lämnas tomt för bildens alt-text från mediebiblioteket.',
				'condition'   => array( 'type' => array( 'image', 'video' ) ),
			)
		);

		$r->add_control(
			'headline',
			array(
				'label'     => 'Rubrik',
				'type'      => Controls_Manager::TEXTAREA,
				'rows'      => 3,
				'default'   => 'Human design, AI-powered.',
				'condition' => array( 'type' => 'text' ),
			)
		);

		$r->add_control(
			'line',
			array(
				'label'     => 'Liten rad',
				'type'      => Controls_Manager::TEXT,
				'default'   => 'DAY Studio',
				'condition' => array( 'type' => 'text' ),
			)
		);

		$r->add_control(
			'card_bg',
			array(
				'label'     => 'Kortfärg',
				'type'      => Controls_Manager::COLOR,
				'default'   => '#FF8888',
				'condition' => array( 'type' => 'text' ),
			)
		);

		$r->add_control(
			'card_color',
			array(
				'label'     => 'Textfärg',
				'type'      => Controls_Manager::COLOR,
				'default'   => '#2C2E30',
				'condition' => array( 'type' => 'text' ),
			)
		);

		$r->add_control(
			'size',
			array(
				'label'     => 'Storlek',
				'type'      => Controls_Manager::SELECT,
				'default'   => 'm',
				'separator' => 'before',
				'options'   => array(
					's' => 'Liten',
					'm' => 'Mellan',
					'l' => 'Stor',
				),
			)
		);

		$r->add_control(
			'format',
			array(
				'label'   => 'Format',
				'type'    => Controls_Manager::SELECT,
				'default' => '4:5',
				'options' => array(
					'auto' => 'Följ bilden',
					'2:3'  => 'Stående 2:3',
					'3:4'  => 'Stående 3:4',
					'4:5'  => 'Stående 4:5',
					'1:1'  => 'Kvadrat 1:1',
					'4:3'  => 'Liggande 4:3',
					'3:2'  => 'Liggande 3:2',
					'16:9' => 'Liggande 16:9',
				),
				'description' => 'Följ bilden: kortet får bildens eller videons egna proportioner, så inget beskärs. Storlek styr fortfarande hur stort kortet är. Textkort får 4:5.',
			)
		);

		$this->add_control(
			'cards',
			array(
				'label'       => 'Kort',
				'type'        => Controls_Manager::REPEATER,
				'fields'      => $r->get_controls(),
				'default'     => $this->default_cards(),
				'title_field' => '{{{ type }}} · {{{ size }}} · {{{ format }}}',
			)
		);

		$this->end_controls_section();

		/* Corner labels -------------------------------------------------- */
		$this->start_controls_section( 'section_labels', array( 'label' => 'Hörntexter' ) );

		$this->add_control(
			'show_labels',
			array(
				'label'        => 'Visa hörntexter',
				'type'         => Controls_Manager::SWITCHER,
				'default'      => 'yes',
				'return_value' => 'yes',
			)
		);

		$labels = array(
			'label_tl' => array( 'Uppe till vänster', '' ),
			'label_tr' => array( 'Uppe till höger', 'D A Y' ),
			'label_bl' => array( 'Nere till vänster', 'Since 2015' ),
			'label_bc' => array( 'Nere i mitten', 'Human design, AI-powered' ),
			'label_br' => array( 'Nere till höger', 'hello@studioday.se' ),
		);
		foreach ( $labels as $id => $l ) {
			$this->add_control(
				$id,
				array(
					'label'     => $l[0],
					'type'      => Controls_Manager::TEXT,
					'default'   => $l[1],
					'condition' => array( 'show_labels' => 'yes' ),
				)
			);
		}

		$this->end_controls_section();

		/* Glass ---------------------------------------------------------- */
		$this->start_controls_section( 'section_glass', array( 'label' => 'Glas' ) );
		$this->add_control(
			'glass_style',
			array(
				'label'   => 'Stil',
				'type'    => Controls_Manager::SELECT,
				'default' => 'smooth',
				'options' => array(
					'smooth'  => 'Mjuk glasflare',
					'stepped' => 'Stegade kopior (som originalet)',
				),
			)
		);
		$this->slider( 'glass_strength', 'Glasstyrka', 0, 2, 0.05, 1 );
		$this->slider( 'flare_length', 'Flarelängd', 0, 2, 0.05, 1 );
		$this->slider( 'colour_haze', 'Färgsplittring', 0, 2, 0.05, 1 );
		$this->slider( 'glass_start', 'Var effekten börjar', 0.2, 0.9, 0.05, 0.55, 'Lägre värde ger glas längre in mot mitten.' );
		$this->end_controls_section();

		/* Glitch --------------------------------------------------------- */
		$this->start_controls_section( 'section_glitch', array( 'label' => 'Glitch' ) );
		$this->add_control(
			'glitch_mode',
			array(
				'label'       => 'Effekt',
				'type'        => Controls_Manager::SELECT,
				'default'     => 'off',
				'options'     => array(
					'off'    => 'Av',
					'rgb'    => 'RGB-förskjutning',
					'blocks' => 'Digitala rutor',
					'both'   => 'Båda',
				),
				'description' => 'Syns bara i bandets två ändar, där korten är på väg in eller ut.',
			)
		);
		$on = array( 'glitch_mode!' => 'off' );
		$this->slider( 'glitch_strength', 'Styrka', 0, 2, 0.05, 1, '', $on );
		$this->slider( 'glitch_start', 'Var den börjar', 0.3, 0.95, 0.05, 0.7, 'Lägre värde drar effekten längre in mot mitten.', $on );
		$this->slider( 'glitch_rate', 'Hur ofta', 0, 1, 0.05, 0.5, '0 ger bara en svag rest, 1 ger glitch hela tiden.', $on );
		$this->slider( 'glitch_tempo', 'Tempo (byten per sekund)', 2, 30, 1, 12, '', $on );
		$this->slider( 'glitch_block', 'Rut- och radstorlek (px)', 8, 120, 2, 36, '', $on );
		$this->slider( 'glitch_split', 'Färgseparation', 0, 2, 0.05, 1, 'Hur långt rött och blått dras isär. Gäller RGB-förskjutning.', array( 'glitch_mode' => array( 'rgb', 'both' ) ) );
		$this->end_controls_section();

		/* Motion --------------------------------------------------------- */
		$this->start_controls_section( 'section_motion', array( 'label' => 'Rörelse' ) );

		$this->add_control(
			'playing',
			array(
				'label'        => 'Spela',
				'type'         => Controls_Manager::SWITCHER,
				'default'      => 'yes',
				'return_value' => 'yes',
			)
		);

		$this->add_control(
			'motion_mode',
			array(
				'label'   => 'Rörelse',
				'type'    => Controls_Manager::SELECT,
				'default' => 'step',
				'options' => array(
					'step'       => 'Stegvis (som originalet)',
					'continuous' => 'Jämnt flöde',
				),
			)
		);

		$this->slider( 'speed', 'Hastighet', 0.25, 3, 0.05, 1 );

		$this->add_control(
			'reverse',
			array(
				'label'        => 'Vänd rörelseriktningen',
				'type'         => Controls_Manager::SWITCHER,
				'default'      => '',
				'return_value' => 'yes',
			)
		);
		$this->end_controls_section();

		/* Layout --------------------------------------------------------- */
		$this->start_controls_section( 'section_layout', array( 'label' => 'Riktning och layout' ) );

		$this->add_control(
			'stack',
			array(
				'label'       => 'Överlappning',
				'type'        => Controls_Manager::SELECT,
				'default'     => 'entering',
				'options'     => array(
					'entering' => 'Kort på väg in ligger överst',
					'leaving'  => 'Kort på väg ut ligger överst',
				),
				'description' => 'Ordningen är fast längs bandet, så korten byter aldrig plats i djupled.',
			)
		);

		$this->add_responsive_control(
			'direction',
			array(
				'label'   => 'Riktning',
				'type'    => Controls_Manager::SELECT,
				'default' => 'down',
				'options' => array(
					'down'       => 'Diagonal ↘ (uppe vänster – nere höger)',
					'up'         => 'Diagonal ↗ (nere vänster – uppe höger)',
					'horizontal' => 'Horisontell',
					'vertical'   => 'Vertikal',
					'custom'     => 'Egen vinkel',
				),
			)
		);

		$this->add_responsive_control(
			'angle',
			array(
				'label'       => 'Egen vinkel (°)',
				'type'        => Controls_Manager::SLIDER,
				'range'       => array( 'px' => array( 'min' => -90, 'max' => 90, 'step' => 1 ) ),
				'default'     => array( 'size' => 40 ),
				'description' => 'Används när Riktning är Egen vinkel. 0 är horisontell, positivt lutar nedåt åt höger.',
			)
		);

		$this->add_responsive_control(
			'offset_x',
			array(
				'label'   => 'Flytta bandet sidled (%)',
				'type'    => Controls_Manager::SLIDER,
				'range'   => array( 'px' => array( 'min' => -50, 'max' => 50, 'step' => 1 ) ),
				'default' => array( 'size' => 0 ),
			)
		);

		$this->add_responsive_control(
			'offset_y',
			array(
				'label'   => 'Flytta bandet höjdled (%)',
				'type'    => Controls_Manager::SLIDER,
				'range'   => array( 'px' => array( 'min' => -50, 'max' => 50, 'step' => 1 ) ),
				'default' => array( 'size' => 0 ),
			)
		);

		$this->slider( 'curve', 'Böj bandet', -1, 1, 0.05, 0, 'Positivt böjer ändarna åt ena hållet, negativt åt det andra.' );

		$this->add_responsive_control(
			'card_scale',
			array(
				'label'       => 'Kortstorlek',
				'type'        => Controls_Manager::SLIDER,
				'range'       => array( 'px' => array( 'min' => 0.4, 'max' => 1.6, 'step' => 0.05 ) ),
				'default'     => array( 'size' => 1 ),
				'separator'   => 'before',
				'description' => 'Skalar alla kort, per enhet. Storleken på varje kort ställer du i listan.',
			)
		);
		$this->slider( 'gap', 'Avstånd', -30, 30, 1, -8, 'Negativt värde ger överlapp.' );
		$this->slider( 'tilt', 'Lutning vid kanterna (°)', 0, 40, 1, 20 );
		$this->slider( 'growth', 'Förstoring vid kanterna', 0, 1, 0.05, 0.35 );
		$this->slider( 'jitter', 'Spridning', 0, 2, 0.05, 1 );
		$this->end_controls_section();

		/* Stage ---------------------------------------------------------- */
		$this->start_controls_section( 'section_stage', array( 'label' => 'Scen' ) );

		$this->add_responsive_control(
			'stage_height',
			array(
				'label'          => 'Höjd',
				'type'           => Controls_Manager::SLIDER,
				'size_units'     => array( 'vh', 'px' ),
				'range'          => array(
					'vh' => array( 'min' => 30, 'max' => 100 ),
					'px' => array( 'min' => 300, 'max' => 1400 ),
				),
				'default'        => array( 'unit' => 'vh', 'size' => 100 ),
				'tablet_default' => array( 'unit' => 'vh', 'size' => 90 ),
				'mobile_default' => array( 'unit' => 'vh', 'size' => 85 ),
				'selectors'      => array( '{{WRAPPER}} .dgc' => 'height: {{SIZE}}{{UNIT}};' ),
			)
		);

		$this->add_control(
			'stage_bg',
			array(
				'label'       => 'Bakgrund',
				'type'        => Controls_Manager::COLOR,
				'default'     => '',
				'description' => 'Lämna tom så syns sajtens egen bakgrund.',
				'selectors' => array( '{{WRAPPER}} .dgc' => '--dgc-bg: {{VALUE}};' ),
			)
		);

		$this->add_control(
			'radius',
			array(
				'label'      => 'Hörnradie på korten',
				'type'       => Controls_Manager::SLIDER,
				'size_units' => array( 'px' ),
				'range'      => array( 'px' => array( 'min' => 0, 'max' => 40 ) ),
				'default'    => array( 'unit' => 'px', 'size' => 0 ),
			)
		);

		$this->add_control(
			'full_bleed',
			array(
				'label'        => 'Kant till kant',
				'type'         => Controls_Manager::SWITCHER,
				'default'      => '',
				'return_value' => 'yes',
				'description'  => 'Bryter ut ur en boxad container. Bäst är en container i full bredd utan padding, då behövs inte detta.',
			)
		);

		$this->add_control(
			'card_font',
			array(
				'label'       => 'Typsnitt i textkort',
				'type'        => Controls_Manager::TEXT,
				'default'     => 'Space Grotesk',
				'description' => 'Måste redan vara laddat på sajten.',
			)
		);

		$this->end_controls_section();

		/* Video ---------------------------------------------------------- */
		$this->start_controls_section( 'section_video', array( 'label' => 'Video' ) );
		$this->slider( 'max_videos', 'Max samtidiga videor (dator)', 0, 6, 1, 3 );
		$this->slider( 'max_videos_mobile', 'Max samtidiga videor (mobil)', 0, 3, 1, 2, 'Övriga videor visar sin stillbild.' );
		$this->end_controls_section();

		/* Style: labels -------------------------------------------------- */
		$this->start_controls_section(
			'section_style_labels',
			array(
				'label' => 'Hörntexter',
				'tab'   => Controls_Manager::TAB_STYLE,
			)
		);

		$this->add_group_control(
			Group_Control_Typography::get_type(),
			array(
				'name'     => 'label_typography',
				'selector' => '{{WRAPPER}} .dgc__labels',
			)
		);

		$this->add_control(
			'label_color',
			array(
				'label'     => 'Färg',
				'type'      => Controls_Manager::COLOR,
				'default'   => '#2C2E30',
				'selectors' => array( '{{WRAPPER}} .dgc' => '--dgc-ink: {{VALUE}};' ),
			)
		);

		$this->end_controls_section();
	}

	/* ------------------------------------------------------------------ */
	/* Render                                                             */
	/* ------------------------------------------------------------------ */

	private function size_of( $settings, $key, $default ) {
		if ( isset( $settings[ $key ]['size'] ) && '' !== $settings[ $key ]['size'] ) {
			return (float) $settings[ $key ]['size'];
		}
		return $default;
	}

	private function media_url( $media, $size = '1536x1536' ) {
		if ( ! empty( $media['id'] ) ) {
			$url = wp_get_attachment_image_url( (int) $media['id'], $size );
			if ( $url ) {
				return $url;
			}
		}
		return ! empty( $media['url'] ) ? $media['url'] : '';
	}

	/**
	 * Width divided by height of a media library file, or 0 when it is not known.
	 */
	private function media_ratio( $media, $size = '1536x1536' ) {
		if ( empty( $media['id'] ) ) {
			return 0;
		}
		$id = (int) $media['id'];
		if ( 'image/svg+xml' === get_post_mime_type( $id ) ) {
			return 0; // WordPress does not know the size of an SVG: the browser does.
		}
		if ( wp_attachment_is( 'video', $id ) ) {
			$meta = wp_get_attachment_metadata( $id );
			return ! empty( $meta['width'] ) && ! empty( $meta['height'] ) ? $meta['width'] / $meta['height'] : 0;
		}
		$src = wp_get_attachment_image_src( $id, $size );
		return $src && $src[1] > 1 && $src[2] > 1 ? $src[1] / $src[2] : 0;
	}

	private function media_alt( $card ) {
		if ( ! empty( $card['alt'] ) ) {
			return $card['alt'];
		}
		$id = 0;
		if ( ! empty( $card['image']['id'] ) ) {
			$id = (int) $card['image']['id'];
		} elseif ( ! empty( $card['poster']['id'] ) ) {
			$id = (int) $card['poster']['id'];
		}
		return $id ? (string) get_post_meta( $id, '_wp_attachment_image_alt', true ) : '';
	}

	private function render_card( $card ) {
		$type   = isset( $card['type'] ) ? $card['type'] : 'placeholder';
		$size   = isset( $card['size'] ) ? $card['size'] : 'm';
		$format = isset( $card['format'] ) ? $card['format'] : '4:5';
		$attrs  = sprintf( ' data-size="%s" data-format="%s"', esc_attr( $size ), esc_attr( $format ) );
		if ( 'auto' === $format && in_array( $type, array( 'image', 'video' ), true ) ) {
			$ratio = $this->media_ratio( isset( $card[ $type ] ) ? $card[ $type ] : array() );
			if ( $ratio > 0 ) {
				$attrs .= sprintf( ' data-ratio="%s"', esc_attr( number_format( $ratio, 4, '.', '' ) ) );
			}
		}

		if ( 'image' === $type ) {
			$url = $this->media_url( isset( $card['image'] ) ? $card['image'] : array() );
			if ( $url ) {
				printf(
					'<li class="dgc__item dgc__item--image" data-type="image"%s><img src="%s" alt="%s" decoding="async"></li>',
					$attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
					esc_url( $url ),
					esc_attr( $this->media_alt( $card ) )
				);
				return;
			}
			$type = 'placeholder';
		}

		if ( 'video' === $type ) {
			$src = ! empty( $card['video']['url'] ) ? $card['video']['url'] : ( isset( $card['video_url'] ) ? trim( $card['video_url'] ) : '' );
			if ( $src ) {
				$poster = $this->media_url( isset( $card['poster'] ) ? $card['poster'] : array() );
				printf(
					'<li class="dgc__item dgc__item--video" data-type="video"%s><video muted playsinline loop preload="none" data-src="%s"%s aria-label="%s"></video></li>',
					$attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
					esc_url( $src ),
					$poster ? ' poster="' . esc_url( $poster ) . '"' : '',
					esc_attr( $this->media_alt( $card ) )
				);
				return;
			}
			$type = 'placeholder';
		}

		if ( 'text' === $type ) {
			$head  = isset( $card['headline'] ) ? $card['headline'] : '';
			$line  = isset( $card['line'] ) ? $card['line'] : '';
			$bg    = ! empty( $card['card_bg'] ) ? $card['card_bg'] : '#FF8888';
			$color = ! empty( $card['card_color'] ) ? $card['card_color'] : '#2C2E30';
			printf(
				'<li class="dgc__item dgc__item--text" data-type="text"%s data-headline="%s" data-line="%s" data-bg="%s" data-color="%s"><div class="dgc__text" style="--bg:%s;--fg:%s"><span class="dgc__text-line">%s</span><span class="dgc__text-head">%s</span></div></li>',
				$attrs, // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				esc_attr( $head ),
				esc_attr( $line ),
				esc_attr( $bg ),
				esc_attr( $color ),
				esc_attr( $bg ),
				esc_attr( $color ),
				esc_html( $line ),
				nl2br( esc_html( $head ) ) // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			);
			return;
		}

		printf(
			'<li class="dgc__item dgc__item--placeholder" data-type="placeholder"%s aria-hidden="true"><div class="dgc__ph"></div></li>',
			$attrs // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
		);
	}

	private function render_label( $settings, $key, $class ) {
		$text = isset( $settings[ $key ] ) ? trim( (string) $settings[ $key ] ) : '';
		if ( '' === $text ) {
			return;
		}
		$inner = is_email( $text )
			? '<a href="mailto:' . antispambot( $text ) . '">' . antispambot( $text ) . '</a>'
			: esc_html( $text );
		printf( '<span class="dgc__label dgc__label--%s">%s</span>', esc_attr( $class ), $inner ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	}

	/**
	 * Responsive value with Elementor's inheritance: mobile → tablet → desktop.
	 */
	private function resp_value( $settings, $key, $device, $slider, $default ) {
		$chain = array( 'desktop' => array( '' ), 'tablet' => array( '_tablet', '' ), 'mobile' => array( '_mobile', '_tablet', '' ) );
		foreach ( $chain[ $device ] as $suffix ) {
			$v = isset( $settings[ $key . $suffix ] ) ? $settings[ $key . $suffix ] : null;
			if ( $slider ) {
				if ( is_array( $v ) && isset( $v['size'] ) && '' !== $v['size'] ) {
					return (float) $v['size'];
				}
			} elseif ( null !== $v && '' !== $v ) {
				return $v;
			}
		}
		return $default;
	}

	protected function render() {
		$s     = $this->get_settings_for_display();
		$cards = ! empty( $s['cards'] ) && is_array( $s['cards'] ) ? $s['cards'] : array();

		$config = array(
			'glass'  => array(
				'style'    => ( isset( $s['glass_style'] ) && 'stepped' === $s['glass_style'] ) ? 'stepped' : 'smooth',
				'strength' => $this->size_of( $s, 'glass_strength', 1 ),
				'flare'    => $this->size_of( $s, 'flare_length', 1 ),
				'haze'     => $this->size_of( $s, 'colour_haze', 1 ),
				'start'    => $this->size_of( $s, 'glass_start', 0.55 ),
			),
			'glitch' => array(
				'mode'     => ( isset( $s['glitch_mode'] ) && in_array( $s['glitch_mode'], array( 'rgb', 'blocks', 'both' ), true ) ) ? $s['glitch_mode'] : 'off',
				'strength' => $this->size_of( $s, 'glitch_strength', 1 ),
				'start'    => $this->size_of( $s, 'glitch_start', 0.7 ),
				'rate'     => $this->size_of( $s, 'glitch_rate', 0.5 ),
				'tempo'    => $this->size_of( $s, 'glitch_tempo', 12 ),
				'block'    => $this->size_of( $s, 'glitch_block', 36 ),
				'split'    => $this->size_of( $s, 'glitch_split', 1 ),
			),
			'motion' => array(
				'mode'    => ( isset( $s['motion_mode'] ) && 'continuous' === $s['motion_mode'] ) ? 'continuous' : 'step',
				'speed'   => $this->size_of( $s, 'speed', 1 ),
				'playing' => isset( $s['playing'] ) && 'yes' === $s['playing'],
				'reverse' => isset( $s['reverse'] ) && 'yes' === $s['reverse'],
			),
			'layout' => array(
				'scale'      => 1,
				'gap'        => $this->size_of( $s, 'gap', -8 ),
				'tilt'       => $this->size_of( $s, 'tilt', 20 ),
				'growth'     => $this->size_of( $s, 'growth', 0.35 ),
				'jitter'     => $this->size_of( $s, 'jitter', 1 ),
				'curve'      => $this->size_of( $s, 'curve', 0 ),
				'stack'      => ( isset( $s['stack'] ) && 'leaving' === $s['stack'] ) ? 'leaving' : 'entering',
				'responsive' => array(),
			),
			'stage'  => array(
				'radius' => $this->size_of( $s, 'radius', 0 ),
			),
			'video'  => array(
				'max'       => (int) $this->size_of( $s, 'max_videos', 3 ),
				'maxMobile' => (int) $this->size_of( $s, 'max_videos_mobile', 2 ),
			),
			'font'   => ! empty( $s['card_font'] ) ? sanitize_text_field( $s['card_font'] ) : 'Space Grotesk',
		);

		foreach ( array( 'desktop', 'tablet', 'mobile' ) as $device ) {
			$direction = $this->resp_value( $s, 'direction', $device, false, 'down' );
			$config['layout']['responsive'][ $device ] = array(
				'direction' => in_array( $direction, array( 'down', 'up', 'horizontal', 'vertical', 'custom' ), true ) ? $direction : 'down',
				'angle'     => $this->resp_value( $s, 'angle', $device, true, 40 ),
				'ox'        => $this->resp_value( $s, 'offset_x', $device, true, 0 ),
				'oy'        => $this->resp_value( $s, 'offset_y', $device, true, 0 ),
				'scale'     => $this->resp_value( $s, 'card_scale', $device, true, 1 ),
			);
		}

		$classes = 'dgc' . ( ( isset( $s['full_bleed'] ) && 'yes' === $s['full_bleed'] ) ? ' dgc--bleed' : '' );

		printf(
			'<div class="%s" data-config="%s" style="--dgc-font:\'%s\', system-ui, sans-serif">',
			esc_attr( $classes ),
			esc_attr( wp_json_encode( $config ) ),
			esc_attr( $config['font'] )
		);
		echo '<canvas class="dgc__canvas" aria-hidden="true"></canvas>';
		echo '<ul class="dgc__items">';
		foreach ( $cards as $card ) {
			$this->render_card( $card );
		}
		echo '</ul>';

		if ( isset( $s['show_labels'] ) && 'yes' === $s['show_labels'] ) {
			echo '<div class="dgc__labels">';
			$this->render_label( $s, 'label_tl', 'tl' );
			$this->render_label( $s, 'label_tr', 'tr' );
			$this->render_label( $s, 'label_bl', 'bl' );
			$this->render_label( $s, 'label_bc', 'bc' );
			$this->render_label( $s, 'label_br', 'br' );
			echo '</div>';
		}
		echo '</div>';
	}
}
