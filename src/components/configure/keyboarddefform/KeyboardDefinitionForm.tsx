/* eslint-disable no-undef */
import React, { useEffect, useState } from 'react';
import { KeyboardDefinitionSchema } from '../../../gen/types/KeyboardDefinition';

import {
  KeyboardDefinitionFormActionsType,
  KeyboardDefinitionFormStateType,
} from './KeyboardDefinitionForm.container';
import './KeyboardDefinitionForm.scss';
import { KeyboardDefinitionFormPart } from '../../common/keyboarddefformpart/KeyboardDefinitionFormPart';
import { Logo } from '../../common/logo/Logo';
import { loadAmarkKeyboardDefinition, isAmarkKeyboard } from '../../../utils/AutoImportUtils';

type KeyboardDefinitionFormState = {
  initializingKeyboard: boolean;
  amarkKeyboardDefinition: KeyboardDefinitionSchema | null;
  autoImportAttempted: boolean;
};

type OwnProps = {};
type KeyboardDefinitionFormProps = OwnProps &
  Partial<KeyboardDefinitionFormStateType> &
  Partial<KeyboardDefinitionFormActionsType>;

export default class KeyboardDefinitionForm extends React.Component<
  KeyboardDefinitionFormProps,
  KeyboardDefinitionFormState
> {
  constructor(
    props: KeyboardDefinitionFormProps | Readonly<KeyboardDefinitionFormProps>
  ) {
    super(props);
    this.state = {
      initializingKeyboard: false,
      amarkKeyboardDefinition: null,
      autoImportAttempted: false,
    };
  }

  componentDidMount() {
    console.log('KeyboardDefinitionForm mounted, keyboardInfo:', this.props.keyboardInfo);
    // Load amark keyboard definition for auto-import
    loadAmarkKeyboardDefinition().then((definition) => {
      console.log('Loaded amark keyboard definition:', definition);
      if (definition) {
        this.setState({ amarkKeyboardDefinition: definition });
        // Only trigger auto-import if keyboard is already connected
        if (this.props.keyboardInfo) {
          this.handleAutoImport(definition);
        }
      }
    });
  }

  componentDidUpdate(prevProps: KeyboardDefinitionFormProps) {
    console.log('KeyboardDefinitionForm updated, keyboardInfo changed:', {
      prev: prevProps.keyboardInfo,
      current: this.props.keyboardInfo
    });
    // Check if keyboard info became available or changed
    if (this.props.keyboardInfo && !prevProps.keyboardInfo && this.state.amarkKeyboardDefinition) {
      console.log('Keyboard info became available, triggering auto-import');
      // Add a delay to ensure the keyboard is fully connected and authorized
      setTimeout(() => {
        this.handleAutoImport(this.state.amarkKeyboardDefinition!);
      }, 2000);
    }
  }

  componentWillUnmount() {
    this.setState({ initializingKeyboard: false });
  }

  private handleAutoImport = (amarkKeyboardDefinition: KeyboardDefinitionSchema) => {
    console.log('handleAutoImport called', {
      autoImportAttempted: this.state.autoImportAttempted,
      keyboardInfo: this.props.keyboardInfo,
      amarkKeyboardDefinition: amarkKeyboardDefinition
    });

    if (this.state.autoImportAttempted || !this.props.keyboardInfo) {
      console.log('Auto-import skipped:', {
        autoImportAttempted: this.state.autoImportAttempted,
        hasKeyboardInfo: !!this.props.keyboardInfo
      });
      return;
    }

    // Check if the connected keyboard matches the amark keyboard
    const isMatch = isAmarkKeyboard(this.props.keyboardInfo, amarkKeyboardDefinition);
    console.log('Keyboard match check:', {
      keyboardInfo: this.props.keyboardInfo,
      amarkKeyboardDefinition: {
        vendorId: amarkKeyboardDefinition.vendorId,
        productId: amarkKeyboardDefinition.productId
      },
      isMatch
    });

    if (isMatch) {
      console.log('Auto-importing amark keyboard definition');
      this.setState({ autoImportAttempted: true });
      // Trigger the keyboard definition upload immediately
      this.onLoadFile(amarkKeyboardDefinition);
    }
  };

  private onLoadFile(keyboardDefinition: KeyboardDefinitionSchema) {
    this.setState({ initializingKeyboard: true });
    this.props.onDropFile!(keyboardDefinition);
  }

  render() {
    if (this.state.initializingKeyboard) {
      return (
        <div className="keyboarddefinitionform-wrapper">
          <div className="initializing">
            <Logo width={192} animation={true} color={'#3f51b5'} />
          </div>
        </div>
      );
    } else {
      return (
        <KeyboardDefinitionFormPart
          messageHtml={`Please import your <strong>${
            this.props.keyboardInfo!.productName
          }</strong> definition file(<a href="https://caniusevia.com/docs/specification/" target="_blank" rel="noreferrer">.json</a>).`}
          validateDeviceIds={true}
          deviceVendorId={this.props.keyboardInfo!.vendorId}
          deviceProductId={this.props.keyboardInfo!.productId}
          onLoadFile={(kd) => {
            this.onLoadFile(kd);
          }}
        />
      );
    }
  }
}
